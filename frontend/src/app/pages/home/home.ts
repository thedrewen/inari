import { Component, isDevMode, OnDestroy, OnInit, signal } from '@angular/core';
import { InariService } from '../../services/inari.service';
import { NavBar } from '../../components/nav-bar/nav-bar';
import { Footer } from '../../components/footer/footer';
import { ActivatedRoute } from '@angular/router';
import { Meta } from '@angular/platform-browser';
import { AudioService } from '../../services/audio.service';


@Component({
    selector: 'app-home',
    imports: [NavBar, Footer],
    templateUrl: './home.html',
    styleUrl: './home.scss'
})
export class Home implements OnInit, OnDestroy {

    public settingsOpen = signal(false);
    public connectByQuery = signal(false);
    public inariVersion = signal('dev-version');

    constructor (
        public readonly is: InariService,
        private readonly activatedRoute: ActivatedRoute,
        private readonly meta: Meta,
        public readonly audioService: AudioService
    ) {
        const query: any = this.activatedRoute.snapshot.queryParams;
        if (query.channel && query.code) {
            this.channel.set(query.channel);
            this.authCode.set(query.code);
            this.connectByQuery.set(true);
        } else {
            if (!isDevMode()) {
                const default_channel = meta.getTag('name="default-channel"');
                this.channel.set(default_channel?.content ?? 'default');
                const inari_version = meta.getTag('name="inari-version"');
                this.inariVersion.set(inari_version?.content ?? 'dev-version');
            }
        }
    }

    ngOnInit(): void {}
    ngOnDestroy(): void {
        this.is.disconnect();
    }

    public onConnection = signal(false);
    async login() {
        this.onConnection.set(true);
        await this.is.init(this.authCode(), this.channel());
        this.onConnection.set(false);
    }

    public authCode = signal('');
    public channel = signal('default');

    updateAuthCode(value: string) {
        this.authCode.set(value);
    }

    updateChannel(value: string) {
        this.channel.set(value);
    }

    toggleSettings() {
        this.settingsOpen.update((v) => !v);
    }

    async handleChangeMicrophone(event: Event) {
        this.audioService.setMicrophone((event.target as HTMLSelectElement).value);
        
        const micro_stream = await this.audioService.getMicrophoneStream();
        await this.is.changeProducerTrack(micro_stream.getTracks()[0]);
        this.audioService.closeMediaStream('inari-self-input');
        this.audioService.registerMediaStream('inari-self-input', micro_stream);
    }

    async handleChangeSpeaker(event: Event) {
        this.audioService.setSpeaker((event.target as HTMLSelectElement).value);
    }
}