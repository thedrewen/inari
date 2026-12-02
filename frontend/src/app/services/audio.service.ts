import { Service, signal } from '@angular/core';

@Service()
export class AudioService {

    private streams: Map<string, MediaStream> = new Map();
    private audios: Map<string, HTMLAudioElement> = new Map();
    private panners: Map<string, PannerNode> = new Map();
    private gains: Map<string, GainNode> = new Map();

    public audioContext!: AudioContext;

    public microphones = signal<MediaDeviceInfo[]>([]);
    public ouputAudios = signal<MediaDeviceInfo[]>([]);

    public currentMicrophone = signal<string>("");
    public currentOuputAudio = signal<string>("");

    public hasMicroPermission = signal<boolean>(false);
    public cannotSelectSkinId = signal<boolean>(false);

    private readonly deviceEvent = () => this.loadDevices();

    public contextStreamDestination!: MediaStreamAudioDestinationNode;
    private contextAudio!: HTMLAudioElement;

    async load() {
        if (!this.audioContext || this.audioContext.state === 'closed') {
            this.audioContext = new AudioContext();
        }
        this.contextStreamDestination = this.audioContext.createMediaStreamDestination();
        this.contextAudio = new Audio();
        this.contextAudio.srcObject = this.contextStreamDestination.stream;
        await this.contextAudio.play().catch(() => {});
        await this.loadDevices();

        if (!this.cannotSelectSkinId()) {
            await this.contextAudio.setSinkId(this.currentOuputAudio());
        }

        navigator.mediaDevices.addEventListener('devicechange', this.deviceEvent);
    }

    async unload() {
        if (this.contextAudio) {
            this.contextAudio.pause();
            this.contextAudio.srcObject = null;
        }
        this.audioContext?.close();
        navigator.mediaDevices.removeEventListener('devicechange', this.deviceEvent);
    }


    // Private

    private async loadDevices() {
        if (await this.checkMicroPermission()) {
            this.hasMicroPermission.set(true);

            const devices = await navigator.mediaDevices.enumerateDevices();
            const micros = devices.filter((d) => d.kind == 'audioinput');
            const outputs = devices.filter((d) => d.kind == 'audiooutput');

            if (!micros.some((d) => d.deviceId === this.currentMicrophone())) {
                this.currentMicrophone.set(micros.find((v) => v.deviceId == 'default')?.deviceId ?? micros[0]?.deviceId ?? "");
            }
            this.microphones.set(micros);
            
            let outputLost = !outputs.some((d) => d.deviceId === this.currentOuputAudio());
            if (outputLost) {
                this.currentOuputAudio.set(outputs.find((v) => v.deviceId == 'default')?.deviceId ?? outputs[0]?.deviceId ?? "");
            }
            this.ouputAudios.set(outputs);

            const audio = new Audio();
            this.cannotSelectSkinId.set(!(typeof audio.setSinkId === 'function'));

            if (outputLost) {
                this.setSpeaker(this.currentOuputAudio());
            }
        }
    }

    private async checkMicroPermission() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach((track) => track.stop());
            return true;
        } catch (error) {
            return false;
        }
    }

    // Public

    public setAudioContextForward(x: number, y: number, z: number) {
        const l = this.audioContext.listener;
        const t = this.audioContext.currentTime;
        if (l) {
            if (l.forwardX) {
                l.forwardX.setTargetAtTime(x, t, 0.1);
                l.forwardY.setTargetAtTime(y, t, 0.1);
                l.forwardZ.setTargetAtTime(z, t, 0.1);
            } else {
                // Obsolete in Firefox, but the `forwardX,Y,Z` function does not exist in Firefox
                l.setOrientation(x, y, z, 0, 1, 0);
            }
        }
    }

    public resetAudioContext() {
        const l = this.audioContext.listener;
        if (l.positionX) {
            const t = this.audioContext.currentTime;
            l.positionX.setValueAtTime(0, t);
            l.positionY.setValueAtTime(0, t);
            l.positionZ.setValueAtTime(0, t);
        } else {
            (l as any).setPosition(0, 0, 0);
        }
        this.audioContext.resume().catch(() => console.log('Resuming audioContext failed !'));
    }

    public setSpeaker(v: string) {
        this.currentOuputAudio.set(v);
        if (!this.cannotSelectSkinId()) {
            this.contextAudio.setSinkId(v);
        }
    }

    async getMicrophoneStream() {
        return await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: this.currentMicrophone() } } });
    }

    async setMicrophone(deviceId: string) {
        this.currentMicrophone.set(deviceId);
    }

    async closeAll(id: string) {
        this.closeMediaStream(id);
        this.closeGain(id);
        this.closePanner(id);
        this.closeAudio(id);
    }

    // MediaStreams
    createStream(track: MediaStreamTrack, id: string | null = null) {
        const stream = new MediaStream();
        stream.addTrack(track);

        if (id) {
            this.registerMediaStream(id, stream);
        }

        return stream;
    }

    getMediaStream(id: string): MediaStream | undefined {
        return this.streams.get(id);
    }

    registerMediaStream(id: string, stream: MediaStream): void {
        this.streams.set(id, stream);
    }

    closeMediaStream(id: string): void {
        const stream = this.getMediaStream(id);
        if (stream) {
            this.streams.delete(id);
            for (let t of stream.getTracks()) {
                t.stop();
            }
        }
    }

    // Audio
    async createAudioFromStream(stream: MediaStream, id: string | null = null) {
        const audio = new Audio();
        audio.srcObject = stream;
        if (!this.cannotSelectSkinId()) {
            audio.setSinkId(this.currentOuputAudio());
        }

        if (id) {
            this.registerAudio(id, audio);
        }

        return audio;
    }
    async createAudioFromUrl(url: string, id: string | null = null) {
        const audio = new Audio(url);
        if (!this.cannotSelectSkinId()) {
            audio.setSinkId(this.currentOuputAudio());
        }
        return audio;
    }

    getAudio(id: string): HTMLAudioElement | undefined {
        return this.audios.get(id);
    }

    registerAudio(id: string, audio: HTMLAudioElement): void {
        this.audios.set(id, audio);
    }

    closeAudio(id: string): void {
        const audio = this.getAudio(id);
        if (audio) {
            audio.pause();
            audio.srcObject = null;

            this.audios.delete(id);
        }
    }

    // Panner 
    createPanner(max_distance: number, id: string | null = null): PannerNode {
        const panner = this.audioContext.createPanner();
        panner.distanceModel = 'linear';
        panner.maxDistance = max_distance;
        panner.coneInnerAngle = 360;
        panner.rolloffFactor = 1;
        panner.refDistance = 1;

        if (id) {
            this.registerPanner(id, panner);
        }

        return panner;
    }

    setPositionPanner(id: string, x: number, y: number, z: number) {
        const now = this.audioContext.currentTime;
        const panner = this.getPanner(id);
        if (panner) {
            panner.positionX.setTargetAtTime(x, now, 0.1);
            panner.positionY.setTargetAtTime(y, now, 0.1);
            panner.positionZ.setTargetAtTime(z, now, 0.1);
        }
    }

    registerPanner(id: string, panner: PannerNode): void {
        this.panners.set(id, panner);
    }

    getPanner(id: string): undefined | PannerNode {
        return this.panners.get(id);
    }

    closePanner(id: string): void {
        const panner = this.getPanner(id);
        if (panner) {
            panner.disconnect();
            this.panners.delete(id);
        }
    }

    // Gain
    createGain(id: string | null = null): GainNode {
        const gain = this.audioContext.createGain();
        gain.gain.value = 1;

        if (id) {
            this.registerGain(id, gain);
        }

        return gain;
    }

    setGainTarget(id: string, volume: number) {
        const now = this.audioContext.currentTime;
        const gain = this.getGain(id);
        if (gain) {
            gain.gain.setTargetAtTime(volume / 100, now, 0.1);
        }
    }

    registerGain(id: string, gain: GainNode): void {
        this.gains.set(id, gain);
    }

    getGain(id: string): undefined | GainNode {
        return this.gains.get(id);
    }

    closeGain(id: string): void {
        const gain = this.getGain(id);
        if (gain) {
            gain.disconnect();
            this.gains.delete(id);
        }
    }
}