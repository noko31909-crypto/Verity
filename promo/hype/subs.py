import os, subprocess
from mix import VO

D = os.path.dirname(os.path.abspath(__file__))
TEXT = {
    'H1': 'Ошибся?', 'H2': 'Отлично!', 'P1': 'Обычный тест скажет только: «неверно».', 'P2': 'А Noxel скажет — почему!',
    'F1': 'Находит причину.', 'F2': 'Объясняет по шагам.', 'F3': 'Знает, что ты уже понял.', 'F4': 'И бьёт точно в слабое место!',
    'F5': '225 задач.', 'F6': '18 уроков.', 'F7': '3D-мир.', 'F8': 'Отчёт для учителя.', 'X1': 'А теперь — всё это в кармане!',
    'N1': 'NexoLED!', 'N3': 'Собрали сами — от пайки до корпуса.', 'N2': 'Без интернета. На трёх языках.',
    'S1': 'Всё проверено кодом.', 'S2': 'Браузер. Android. NexoLED.', 'E1': 'Noxel!', 'E2': 'Учимся на ошибках!',
}


def dur(p):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p],
                                capture_output=True, text=True).stdout)


def ts(t):
    ms = int(round(t * 1000))
    return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'


cues = []
for name, t, tempo in VO:
    cues.append([t + 0.05, t + dur(os.path.join(D, 'gen', name + '.mp3')) / tempo, TEXT[name]])
for i in range(len(cues) - 1):
    cues[i][1] = min(cues[i][1] + 0.1, cues[i + 1][0] - 0.04)
with open(os.path.join(D, 'out', 'subs.srt'), 'w', encoding='utf-8') as f:
    for i, (a, b, s) in enumerate(cues, 1):
        f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{s}\n\n')
print(len(cues), 'cues')
