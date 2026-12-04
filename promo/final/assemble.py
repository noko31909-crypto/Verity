# Сборка финального ролика Noxel: сцены → одинаковые файлы → склейка без перекодирования → звук → mux.
# Запуск из папки материалов: ai/intro.mp4, ai/outro.mp4, explainer.mp4 (promo/render.cjs), device.mp4 (promo/device/render.cjs),
# demo.mp4 + demo.events.json (promo/demo-vo.cjs), vo/*.mp3 (реплики из promo/final/voiceover.json),
# music/sting.mp3, music/bed.mp3, music/explainer.wav, sfx/*.wav (sfx.py), outro/card.png (card.html).
#   python3 assemble.py seg intro demo outro ex device   (перекодировать выбранные сцены)
#   python3 assemble.py all [итог.mp4]                   (недостающие сцены, видео, звук, итог)
import json, os, subprocess, sys

D = os.getcwd()
P = lambda *a: os.path.join(D, *a)
FPS = 30
ENC = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', str(FPS),
       '-video_track_timescale', '15360', '-an']
DEMO_TRIM = 24  # первые 24 кадра записи — белый экран и заглушка до загрузки страницы
SRC = {
    'intro': P('ai', 'intro.mp4'),
    'ex': P('explainer.mp4'),
    'device': P('device.mp4'),
    'demo': P('demo.mp4'),
    'outro': P('ai', 'outro.mp4'),
}
ORDER = ['intro', 'ex', 'device', 'demo', 'outro']
OUT = {k: P('seg', f'{i + 1:02d}-{k}.mp4') for i, k in enumerate(ORDER)}


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stderr[-3000:])
        raise SystemExit(f'ошибка: {" ".join(cmd[:6])} …')
    return r


def frames(path):
    r = run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0',
             '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', path])
    return int(r.stdout.strip())


def dur(path):
    r = run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path])
    return float(r.stdout.strip())


def encode(name):
    src, out = SRC[name], OUT[name]
    tmp = out[:-4] + '.part.mp4'
    if name == 'intro':
        vf = 'fps=30,format=yuv420p,fade=out:st=5.70:d=0.33:color=black'
        cmd = ['ffmpeg', '-y', '-i', src, '-vf', vf]
    elif name == 'ex':
        cmd = ['ffmpeg', '-y', '-i', src, '-vf', 'format=yuv420p']
    elif name == 'device':
        cmd = ['ffmpeg', '-y', '-i', src, '-vf', 'format=yuv420p']
    elif name == 'demo':
        n = frames(src) - DEMO_TRIM
        d = n / FPS
        vf = (f'trim=start_frame={DEMO_TRIM},setpts=PTS-STARTPTS,'
              f'fade=in:st=0:d=0.3:color=0x1A0F2E,fade=out:st={d - 0.45:.3f}:d=0.45:color=0x1A0F2E,format=yuv420p')
        cmd = ['ffmpeg', '-y', '-i', src, '-vf', vf]
    elif name == 'outro':
        fc = ('[0:v]fps=30,format=yuv420p,tpad=stop_mode=clone:stop_duration=1.0[b];'
              '[1:v]format=rgba,fade=in:st=0.7:d=0.6:alpha=1[c];'
              "[b][c]overlay=x=0:y='if(lt(t,0.7),24,if(lt(t,1.3),24*(1.3-t)/0.6,0))':shortest=1,"
              'fade=in:st=0:d=0.4:color=0x1A0F2E,fade=out:st=5.55:d=1.45:color=black,format=yuv420p[v]')
        cmd = ['ffmpeg', '-y', '-i', src, '-loop', '1', '-framerate', '30', '-i', P('outro', 'card.png'),
               '-filter_complex', fc, '-map', '[v]', '-t', '7.0']
    run(cmd + ENC + [tmp])
    os.replace(tmp, out)
    print(f'{name}: {frames(out)} кадров')


def timeline():
    n = {k: frames(OUT[k]) for k in ORDER}
    t, at = 0, {}
    for k in ORDER:
        at[k] = t
        t += n[k] / FPS
    return at, t, n


def build_video():
    lst = P('seg', 'list.txt')
    with open(lst, 'w') as f:
        for k in ORDER:
            f.write(f"file '{OUT[k]}'\n")
    run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', P('seg', 'video.mp4')])
    print('видео:', round(dur(P('seg', 'video.mp4')), 2), 'с')


def build_audio():
    at, END, n = timeline()
    E0, S0, M0, O0 = at['ex'], at['device'], at['demo'], at['outro']
    vo = [('A1', 0.6)]
    vo += [(f'B{i + 1}', E0 + x) for i, x in enumerate([0.35, 7.75, 15.3, 22.8, 30.3, 37.8, 45.3, 52.8, 60.2, 64.4])]
    vo += [(f'C{i + 1}', S0 + x) for i, x in enumerate([0.5, 8.6, 17.7])]
    marks = {k: t for t, k in json.load(open(P('demo.events.json')))}
    trim = DEMO_TRIM / FPS
    vo += [(f'D{i}', M0 + marks[f'D{i}'] - trim) for i in range(1, 8)]
    vo += [('E1', O0 + 0.9)]
    sfx = [(k, M0 + t - trim) for t, k in json.load(open(P('demo.events.json'))) if k in ('ok', 'bad', 'win')]
    bed_len = END - S0
    B0 = 104.5 - bed_len
    fl = []
    ins_paths = []
    def inp(path, pre=None):
        ins_paths.append((path, pre or []))
        return len(ins_paths) - 1

    # голос
    vlabels = []
    for name, t in vo:
        i = inp(P('vo', name + '.mp3'))
        ms = int(round(t * 1000))
        fl.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=2dB,adelay={ms}|{ms}[v{i}]')
        vlabels.append(f'[v{i}]')
    fl.append(f'{"".join(vlabels)}amix=inputs={len(vlabels)}:normalize=0:duration=longest,apad=whole_dur={END:.3f}[vo]')
    fl.append('[vo]asplit=2[vomix][vokey]')
    # музыка
    i = inp(P('music', 'sting.mp3'))
    fl.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=-1dB[m0]')
    i = inp(P('music', 'explainer.wav'))
    d2 = n['ex'] / FPS
    ms = int(round(E0 * 1000))
    fl.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{d2:.3f},asetpts=PTS-STARTPTS,'
              f'afade=t=in:d=0.6,afade=t=out:st={d2 - 1.6:.3f}:d=1.6,volume=-8dB,adelay={ms}|{ms}[m1]')
    i = inp(P('music', 'bed.mp3'))
    ms = int(round(S0 * 1000))
    fl.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim={B0:.3f}:{B0 + bed_len:.3f},asetpts=PTS-STARTPTS,'
              f'afade=t=in:d=1.5,afade=t=out:st={bed_len - 2.5:.3f}:d=2.5,volume=-10dB,adelay={ms}|{ms}[m2]')
    fl.append(f'[m0][m1][m2]amix=inputs=3:normalize=0:duration=longest,apad=whole_dur={END:.3f}[mus]')
    fl.append('[mus][vokey]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=500:makeup=1[musd]')
    # звуки интерфейса
    gain = {'ok': -9, 'bad': -7, 'win': -9}
    slabels = []
    for k, t in sfx:
        i = inp(P('sfx', k + '.wav'))
        ms = int(round(t * 1000))
        fl.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume={gain[k]}dB,adelay={ms}|{ms}[s{i}]')
        slabels.append(f'[s{i}]')
    fl.append(f'{"".join(slabels)}amix=inputs={len(slabels)}:normalize=0:duration=longest,apad=whole_dur={END:.3f}[sfx]')
    fl.append(f'[vomix][musd][sfx]amix=inputs=3:normalize=0:duration=longest,atrim=0:{END:.3f}[mix]')
    graph = ';'.join(fl)
    args = []
    for path, pre in ins_paths:
        args += pre + ['-i', path]
    raw = P('seg', 'mix-raw.wav')
    run(['ffmpeg', '-y'] + args + ['-filter_complex', graph, '-map', '[mix]', '-ar', '48000', '-c:a', 'pcm_s16le', raw])
    # громкость: два прохода loudnorm
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json',
                        '-f', 'null', '-'], capture_output=True, text=True)
    js = json.loads(r.stderr[r.stderr.rindex('{'):r.stderr.rindex('}') + 1])
    ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:"
          f"measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    run(['ffmpeg', '-y', '-i', raw, '-af', ln + ',aresample=48000', '-c:a', 'pcm_s16le', P('seg', 'mix.wav')])
    print('звук: вход', js['input_i'], 'LUFS →', -14, '; длительность', round(END, 2))
    json.dump({'at': at, 'end': END, 'vo': vo, 'sfx': sfx, 'bed_offset': B0}, open(P('seg', 'timeline.json'), 'w'),
              ensure_ascii=False, indent=1)


def mux(out):
    run(['ffmpeg', '-y', '-i', P('seg', 'video.mp4'), '-i', P('seg', 'mix.wav'), '-map', '0:v', '-map', '1:a',
         '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out])
    print('итог:', out, round(dur(out), 2), 'с')


if __name__ == '__main__':
    os.makedirs(P('seg'), exist_ok=True)
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd == 'seg':
        for k in sys.argv[2:]:
            encode(k)
    elif cmd == 'all':
        for k in ORDER:
            if not os.path.exists(OUT[k]):
                encode(k)
        build_video()
        build_audio()
        mux(sys.argv[2] if len(sys.argv) > 2 else P('Noxel promo.mp4'))
