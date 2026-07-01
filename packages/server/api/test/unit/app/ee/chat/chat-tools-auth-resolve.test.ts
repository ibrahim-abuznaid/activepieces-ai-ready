import { AppConnectionStatus, AppConnectionType } from '@activepieces/shared'
import { FastifyBaseLogger } from 'fastify'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// Shared mock fns, hoisted so the vi.mock factories below can reference them.
const mocks = vi.hoisted(() => ({
    getSelectedConnection: vi.fn(),
    getUserProjects: vi.fn(),
    connList: vi.fn(),
    pieceGet: vi.fn(),
    executeAdhocAction: vi.fn(),
}))

vi.mock('../../../../../src/app/ee/chat/chat-approval-gate', () => ({
    chatApprovalGate: { getSelectedConnection: mocks.getSelectedConnection },
}))
vi.mock('../../../../../src/app/ee/chat/chat-helpers', () => ({
    chatHelpers: { getUserProjects: mocks.getUserProjects },
}))
vi.mock('../../../../../src/app/ee/chat/prompt/chat-prompt', () => ({
    chatPrompt: { projectDisplayName: () => 'Test Project' },
}))
vi.mock('../../../../../src/app/app-connection/app-connection-service/app-connection-service', () => ({
    appConnectionService: () => ({ list: mocks.connList }),
}))
vi.mock('../../../../../src/app/pieces/metadata/piece-metadata-service', () => ({
    pieceMetadataService: () => ({ get: mocks.pieceGet }),
}))
// Keep every real export (other loaded mcp tools depend on them); override only executeAdhocAction.
vi.mock('../../../../../src/app/mcp/tools/flow-run-utils', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../../../../../src/app/mcp/tools/flow-run-utils')>()),
    executeAdhocAction: mocks.executeAdhocAction,
}))

const { executeCrossProjectTool } = await import('../../../../../src/app/ee/chat/tools/chat-tools')

const mockLog: FastifyBaseLogger = {
    debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn(),
    fatal: vi.fn(), trace: vi.fn(), child: vi.fn(), silent: vi.fn(), level: 'info',
} as unknown as FastifyBaseLogger

const PROJECT = { id: 'proj-1', platformId: 'plat-1', displayName: 'Test Project' }
const EXEC_SENTINEL = { content: [{ type: 'text', text: 'executed' }] }

function connection(overrides: Partial<{ externalId: string, status: AppConnectionStatus }> = {}) {
    return {
        displayName: 'Dev Reoon',
        externalId: overrides.externalId ?? 'conn-1',
        status: overrides.status ?? AppConnectionStatus.ACTIVE,
        type: AppConnectionType.SECRET_TEXT,
        value: { type: 'SECRET_TEXT', secret_text: 'x' },
    }
}

function callExecute() {
    return executeCrossProjectTool({
        toolName: 'ap_execute_action',
        toolInput: { pieceName: 'reoon-verifier', actionName: 'verify_email', input: { email: 'a@b.com' } },
        platformId: 'plat-1',
        userId: 'user-1',
        conversationId: 'conv-1',
        log: mockLog,
    })
}

describe('runChatAdhocAction — auth auto-resolve when the picker was skipped', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mocks.getUserProjects.mockResolvedValue([PROJECT])
        mocks.pieceGet.mockResolvedValue({ auth: { type: 'SECRET_TEXT' } }) // requires auth
        mocks.executeAdhocAction.mockResolvedValue(EXEC_SENTINEL)
    })

    it('auto-resolves the sole active connection and executes (bug: previously failed on missing auth)', async () => {
        mocks.getSelectedConnection.mockResolvedValue(null) // picker was skipped
        mocks.connList.mockResolvedValue({ data: [connection({ externalId: 'conn-1' })] })

        const result = await callExecute()

        expect(mocks.executeAdhocAction).toHaveBeenCalledTimes(1)
        expect(mocks.executeAdhocAction.mock.calls[0][0]).toMatchObject({ connectionExternalId: 'conn-1' })
        expect(result).toMatchObject(EXEC_SENTINEL)
    })

    it('steers the agent to the picker (does NOT guess) when multiple active connections exist', async () => {
        mocks.getSelectedConnection.mockResolvedValue(null)
        mocks.connList.mockResolvedValue({ data: [connection({ externalId: 'conn-1' }), connection({ externalId: 'conn-2' })] })

        const result = await callExecute()

        expect(mocks.executeAdhocAction).not.toHaveBeenCalled()
        expect((result as { error: string }).error).toMatch(/ap_show_connection_picker/)
    })

    it('steers the agent to connect when no connection exists', async () => {
        mocks.getSelectedConnection.mockResolvedValue(null)
        mocks.connList.mockResolvedValue({ data: [] })

        const result = await callExecute()

        expect(mocks.executeAdhocAction).not.toHaveBeenCalled()
        expect((result as { error: string }).error).toMatch(/ap_show_connection_required/)
    })

    it('steers to the picker when the only connection is not active (needs reconnect)', async () => {
        mocks.getSelectedConnection.mockResolvedValue(null)
        mocks.connList.mockResolvedValue({ data: [connection({ status: AppConnectionStatus.ERROR })] })

        const result = await callExecute()

        expect(mocks.executeAdhocAction).not.toHaveBeenCalled()
        expect((result as { error: string }).error).toMatch(/ap_show_connection_picker/)
    })

    it('uses a stored picker selection when present (does not auto-resolve)', async () => {
        mocks.getSelectedConnection.mockResolvedValue({ externalId: 'picked-1', label: 'Picked', projectId: 'proj-1' })

        const result = await callExecute()

        expect(mocks.connList).not.toHaveBeenCalled() // never needed discovery
        expect(mocks.executeAdhocAction.mock.calls[0][0]).toMatchObject({ connectionExternalId: 'picked-1' })
        expect(result).toMatchObject(EXEC_SENTINEL)
    })

    it('proceeds without a connection when the piece requires no auth', async () => {
        mocks.getSelectedConnection.mockResolvedValue(null)
        mocks.pieceGet.mockResolvedValue({ auth: null }) // no auth required
        mocks.connList.mockResolvedValue({ data: [] })

        const result = await callExecute()

        expect(mocks.executeAdhocAction).toHaveBeenCalledTimes(1)
        expect(mocks.executeAdhocAction.mock.calls[0][0].connectionExternalId).toBeUndefined()
        expect(result).toMatchObject(EXEC_SENTINEL)
    })
})
