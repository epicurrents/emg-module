/**
 * Epicurrents EMG module types.
 * @package    epicurrents/emg-module
 * @copyright  2025 Sampsa Lohi
 * @license    Apache-2.0
 */

import type {
    BaseModuleSettings,
    BiosignalDataService,
    BiosignalHeaderRecord,
    BiosignalResource,
    CommonBiosignalSettings,
    StudyContext,
} from '@epicurrents/core/types'

/**
 * Data service of an EMG resource. The modality adds no members of its own to the base service;
 * the alias exists so a consumer names the service it holds rather than the generic one, and so a
 * future EMG-only method has a declaration site that is already imported everywhere.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- named seam, see above.
export interface EmgDataService extends BiosignalDataService {
}

/** Settings of the EMG module. The modality adds no settings of its own to the common biosignal set. */
export type EmgModuleSettings = BaseModuleSettings & CommonBiosignalSettings

export interface EmgResource extends BiosignalResource {
    /**
     * Add a cascade montage for every source channel, named `cascade:<channel name>` and labelled with the channel's
     * label. A channel that already has one keeps it. Must be called after the signal buffer is set up.
     * @param rowCount - Number of stacked rows.
     * @param pageLength - Initial length of one row in seconds; the display reassigns it to the page it draws.
     * @returns Names of the cascade montages the recording now has, one per source channel that could be resolved.
     */
    addCascadeMontages (rowCount: number, pageLength: number): Promise<string[]>
    /** Is audio playback currently active. */
    isAudioPlaying: boolean
    /** EMG signal playback position in seconds. */
    playbackPosition: number
    /**
     * Play the EMG signal audio from the given position (in seconds).
     * If no position is given, playback continues from the current position.
     * @param position - Position in seconds to start playback from.
     * @returns Promise that resolves to true if playback started successfully, false otherwise.
     */
    playAudio (position?: number): Promise<boolean>
    /**
     * Pause the EMG signal audio playback.
     * @returns True if playback was paused successfully, false otherwise.
     */
    pauseAudio (): boolean
    /**
     * Rewind (stop) the EMG signal audio playback and reset the position to the start.
     * @returns True if playback was rewound successfully, false otherwise.
     */
    rewindAudio (): boolean
    /**
     * Set the audio gain for playback.
     * @param gain - Gain value (1.0 = no change, 0.5 = half volume, 2.0 = double volume, etc.)
     */
    setAudioGain (gain: number): void
    /**
     * Set the audio signals for playback.
     * @param length - Length of the signals in seconds.
     * @param samplingRate - Sampling rate of the signals in Hz.
     * @param signals - One or more Float32Array containing the audio signals for each channel.
     */
    setAudioSignals (length: number, samplingRate: number, ...signals: Float32Array[]): void
}

/**
 * EMG study context as the WAV reader gives it: the channel count, the sampling rate and the duration in `meta`. A
 * biosignal reader such as the EDF reader gives a channel list and a header instead; {@link EmgStudyDescription} is
 * what a recording reads from either.
 */
export type EmgStudyContext = StudyContext & {
    meta: StudyContext['meta'] & {
        duration: number
        nChannels: number
        samplingRate: number
    }
}

/**
 * What an EMG recording is built from, read from either shape of study an importer gives.
 */
export type EmgStudyDescription = {
    /** The source channels in the order the reader serves their signals. */
    channels: {
        /** Label shown for the channel: the reader's own, or `EMG <n>` where the source names none. */
        label: string
        name: string
        /** Sampling rate in hertz. */
        samplingRate: number
        /**
         * False for a signal the reader serves that holds no muscle activity, such as an EDF+ annotation signal. It
         * keeps its place, so the indices still match the worker's cache, but is not drawn or played.
         */
        visible: boolean
    }[]
    /** Duration of the signal data in seconds. */
    dataDuration: number
    /** The reader's own header (the EDF header), which its worker is set up with; null for a WAV study. */
    formatHeader: object | null
    /** The biosignal header a biosignal reader's worker is set up with; null for a WAV study. */
    header: BiosignalHeaderRecord | null
    /** Sampling rate in hertz that audio plays back at: the highest of the channels'. */
    samplingRate: number
}

export type SetupEmgWorkerResponse = {
    length: number
    samplingRate: number
}
