import { Component, isDevMode, OnDestroy, OnInit, signal } from '@angular/core';
import { AudioService } from '../../services/audio.service';

@Component({
    imports: [],
    selector: 'app-dev',
    styleUrl: './dev.scss',
    templateUrl: './dev.html',
})
export class Dev implements OnInit, OnDestroy {

    constructor (
        public readonly audioService: AudioService
    ) { }
    
    ngOnInit(): void {
        this.audioService.load();
    }

    ngOnDestroy(): void {
        this.audioService.unload();
    }

    listenningTest = signal<boolean>(false);

    async handleTestListenning() {
        this.audioService.closeAudio('dev-test-listenning');
        if (!this.listenningTest()) {
            this.listenningTest.set(true);
            const audio = await this.audioService.createAudioFromUrl('/assets/tapo.wav');
            audio.play();
            audio.addEventListener('ended', () => {
                this.listenningTest.set(false);
            });
        }
    }

    async changeOutputAudio(event: Event) {
        this.audioService.changeOutputAudio((event.target as HTMLSelectElement).value);
    }

    
    listenningSelf = signal<boolean>(false);

    async handleSelfListenning(change: boolean = true) {
        this.audioService.closeMediaStream('dev-self-listenning');
        this.audioService.closeAudio('dev-self-listenning');
        if (!this.listenningSelf() || !change) {
            if (await this.audioService.hasMicroPermission()) {
                const stream = await this.audioService.getMicrophoneStream();
                this.audioService.registerMediaStream('dev-self-listenning', stream);

                const audio = await this.audioService.createAudioFromStream(stream);
                audio.play();
                this.audioService.registerAudio('dev-self-listenning', audio);
                console.log('playing...');
            }
        }
        if (change) {
            this.listenningSelf.update((v) => !v);
        }
    }

    async changeMicrophone(event: Event) {
        this.audioService.currentMicrophone.set((event.target as HTMLSelectElement).value);
        await this.handleSelfListenning(false);
    }
}
