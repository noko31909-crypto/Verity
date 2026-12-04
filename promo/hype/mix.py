import json, os, subprocess, sys

D = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(D, *a)
END = 60.0

VO = [
    ('H1', 0.10, 1.0), ('H2', 2.00, 1.0), ('P1', 3.15, 1.12), ('P2', 6.00, 1.1),
    ('F1', 8.15, 1.0), ('F2', 10.10, 1.0), ('F3', 12.05, 1.0), ('F4', 13.95, 1.1),
    ('F5', 17.05, 1.0), ('F6', 19.05, 1.0), ('F7', 21.05, 1.0), ('F8', 23.05, 1.0),
    ('X1', 25.20, 1.0), ('N1', 30.30, 1.0), ('N3', 38.05, 1.0), ('N2', 42.05, 1.0),
    ('S1', 48.10, 1.0), ('S2', 51.95, 1.1), ('E1', 55.05, 1.0), ('E2', 56.00, 1.0),
]
cuts = [3.95, 6.0, 7.25, 10.0, 12.0, 14.0, 17.0, 19.0, 21.0, 23.0, 28.0, 38.0, 40.0, 42.0, 44.0, 46.0, 52.0, 54.0]
SFX = [('boom', 0.0, 0), ('boom', 16.0, 0), ('boom', 32.0, 0), ('boom', 48.0, -2), ('boom', 55.0, 0),
       ('hit', 8.0, -5), ('hit', 25.0, -5), ('hit', 34.0, -3), ('hit', 50.0, -6), ('hit', 51.0, -6),
       ('shatter', 1.9, -5), ('glitch', 0.0, -10), ('glitch', 31.5, -10),
       ('riser', 30.0, -7), ('swish', 37.0, -8), ('swish', 26.35, -10)]
SFX += [('whoosh', c - 0.22, -11) for c in cuts]
SFX += [('pop', 34.35 + 0.4 * k, -14) for k in range(4)]
SFX += [('pop', 29.55 + 0.17 * k, -18) for k in range(7)]
SFX += [('tick', 48.0 + 0.05 * k, -20) for k in range(15)]
SFX += [('tick', 50.0 + 0.06 * k, -20) for k in range(8)]
SFX += [('tick', 51.0 + 0.05 * k, -20) for k in range(14)]
EXT = {'ok': P('..', 'final', 'sfx', 'ok.wav'), 'bad': P('..', 'final', 'sfx', 'bad.wav'), 'win': P('..', 'final', 'sfx', 'win.wav')}
SFX += [('ok', 16.05, -8), ('bad', 4.05, -10), ('win', 55.1, -9)]


def main():
    def run(cmd):
        r = subprocess.run(cmd, capture_output=True, text=True)
        if r.returncode:
            sys.stderr.write(r.stderr[-3000:])
            raise SystemExit('ffmpeg failed')
        return r


    ins, fl = [], []


    def inp(path, pre=()):
        ins.append((path, list(pre)))
        return len(ins) - 1


    vl = []
    for name, t, tempo in VO:
        i = inp(P('gen', name + '.mp3'))
        ms = int(round(t * 1000))
        chain = f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo'
        if tempo != 1.0:
            chain += f',atempo={tempo}'
        chain += f',highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=2,volume=3dB,adelay={ms}|{ms}[v{i}]'
        fl.append(chain)
        vl.append(f'[v{i}]')
    fl.append(f'{"".join(vl)}amix=inputs={len(vl)}:normalize=0:duration=longest,apad=whole_dur={END}[vo]')
    fl.append('[vo]asplit=2[vomix][vokey]')
    i = inp(P('gen', 'music3.mp3'))
    fl.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{END},asetpts=PTS-STARTPTS,volume=-5dB,afade=t=out:st={END - 0.6}:d=0.6[mus]')
    fl.append('[mus][vokey]sidechaincompress=threshold=0.05:ratio=4:attack=10:release=260:makeup=1[musd]')
    sl = []
    for name, t, g in SFX:
        path = EXT.get(name) or P('sfx', name + '.wav')
        i = inp(path)
        ms = max(0, int(round(t * 1000)))
        fl.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume={g}dB,adelay={ms}|{ms}[s{i}]')
        sl.append(f'[s{i}]')
    fl.append(f'{"".join(sl)}amix=inputs={len(sl)}:normalize=0:duration=longest,apad=whole_dur={END}[sfx]')
    fl.append(f'[vomix][musd][sfx]amix=inputs=3:normalize=0:duration=longest,atrim=0:{END},alimiter=limit=0.95:attack=3:release=60[mix]')
    args = []
    for path, pre in ins:
        args += pre + ['-i', path]
    os.makedirs(P('out'), exist_ok=True)
    raw = P('out', 'mix-raw.wav')
    run(['ffmpeg', '-y'] + args + ['-filter_complex', ';'.join(fl), '-map', '[mix]', '-ar', '48000', '-c:a', 'pcm_s16le', raw])
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1:LRA=9:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True)
    js = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
    ln = (f"loudnorm=I=-14:TP=-1:LRA=9:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:"
          f"measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    run(['ffmpeg', '-y', '-i', raw, '-af', ln + ',aresample=48000', '-c:a', 'pcm_s16le', P('out', 'mix.wav')])
    print('mix: input', js['input_i'], 'LUFS, peak', js['input_tp'])


if __name__ == '__main__':
    main()
