import { Service, signal } from '@angular/core';

@Service()
export class AudioService {
    private streams: Map<string, MediaStream> = new Map();
    private audios: Map<string, HTMLAudioElement> = new Map();

    public microphones = signal<MediaDeviceInfo[]>([]);
    public ouputAudios = signal<MediaDeviceInfo[]>([]);

    public currentMicrophone = signal<string>("");
    public currentOuputAudio = signal<string>("");

    public hasMicroPermission = signal<boolean>(false);

    private readonly deviceEvent = () => this.loadDevices();

    async load() {
        await this.loadDevices();
        navigator.mediaDevices.addEventListener('devicechange', this.deviceEvent);
    }

    async unload() {
        navigator.mediaDevices.removeEventListener('devicechange', this.deviceEvent);
    }


    // Private
    private async loadDevices() {
        if (await this.checkMicroPermission()) {
            this.hasMicroPermission.set(true);

            const devices = await navigator.mediaDevices.enumerateDevices();
            const micros = devices.filter((d) => d.kind == 'audioinput');
            const outputs = devices.filter((d) => d.kind == 'audiooutput');

            this.currentMicrophone.set(micros.find((v) => v.deviceId == 'default')?.deviceId ?? micros[0].deviceId ?? "");
            this.microphones.set(micros);

            this.currentOuputAudio.set(outputs.find((v) => v.deviceId == 'default')?.deviceId ?? micros[0].deviceId ?? "");
            this.ouputAudios.set(outputs);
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
    public changeOutputAudio(v: string) {
        this.currentOuputAudio.set(v);
        [...this.audios.values()].map((a) => a.setSinkId(v));
    }

    async getMicrophoneStream() {
        return await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: this.currentMicrophone() } } });
    }
    
    async playStream(stream: MediaStream) {
        const audio = new Audio();
        audio.srcObject = stream;
        audio.setSinkId(this.currentOuputAudio());
        await audio.play();
        return audio;
    }
    async playUrl(url: string) {
        const audio = new Audio(url);
        audio.setSinkId(this.currentOuputAudio());
        await audio.play();
        return audio;
    }

    // MediaStreams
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
    getAudio(id: string): HTMLAudioElement | undefined {
        return this.audios.get(id);
    }

    registerAudio(id: string, audio: HTMLAudioElement): void {
        this.audios.set(id, audio);
    }

    closeAudio(id: string):void {
        const audio = this.getAudio(id);
        if (audio) {
            audio.pause();
            audio.srcObject = null;

            this.audios.delete(id);
        }
    }
}