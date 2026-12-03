/**
 * Epicurrents EMG service.
 * @package    epicurrents/emg-module
 * @copyright  2025 Sampsa Lohi
 * @license    Apache-2.0
 */

import { GenericBiosignalService } from '@epicurrents/core'
import type { MemoryManager, StudyContext, WorkerResponse } from '@epicurrents/core/types'
import type { EmgDataService, EmgResource, EmgStudyDescription, SetupEmgWorkerResponse } from '#types'
import { Log } from 'scoped-event-log'

const SCOPE = 'EmgService'

export default class EmgService extends GenericBiosignalService implements EmgDataService {

    constructor (recording: EmgResource, worker: Worker, manager?: MemoryManager) {
        super(recording, worker, manager)
        // The listener slot is synchronous while the handler is not, so the rejection has to be
        // caught here; unhandled, a malformed worker message would be reported nowhere.
        this._worker?.addEventListener('message', (message: MessageEvent) => {
            this.handleMessage(message as WorkerResponse).catch((e: unknown) => {
                Log.error(`Handling a worker message failed.`, SCOPE, e instanceof Error ? e : new Error(String(e)))
            })
        })
    }

    get worker () {
        return this._worker
    }

    async handleMessage (message: WorkerResponse) {
        const data = message.data
        if (!data) {
            return false
        }
        return super.handleMessage(message)
    }

    /**
     * Set the worker up on the data file of `study`. A biosignal reader's worker (the EDF reader's) is set up with the
     * study's header and format header as well, which a WAV worker has no use for and is not sent.
     * @param study - The study to read.
     * @param description - The study as {@link EmgRecording.describeStudy} reads it.
     * @param authHeader - Authorization header the worker reads a remote file with, if one is needed.
     */
    async prepareWorker (study: StudyContext, description: EmgStudyDescription, authHeader?: string) {
        // Find the data file. A study that reaches this point without one cannot be set up, and
        // destructuring the absent entry throws a message that names neither the study nor the role.
        const dataFile = study.files.find(f => f.role === 'data')
        if (!dataFile) {
            Log.error(`Study '${study.name}' has no data file to set the worker up with.`, SCOPE)
            return null
        }
        const { file, url } = dataFile
        const properties = new Map<string, unknown>([
            ['file', file],
            ['url', url],
        ])
        if (description.header) {
            properties.set('header', description.header.serializable)
            properties.set('formatHeader', description.formatHeader)
        }
        if (authHeader) {
            properties.set('authHeader', authHeader)
        }
        const commission = this._commissionWorker('setup-worker', properties)
        return commission.promise as Promise<SetupEmgWorkerResponse>
    }
}
