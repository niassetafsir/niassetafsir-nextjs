# Read-along pipeline (Shaykh Ibrāhīm's Arabic recordings → lesson pages)

Built for Lesson 1, December 2026. Produces public/readalong/<lesson>.json
(word timings + glossary, read by src/components/reader/ReadAlong.tsx) and the
paragraph start times in src/data/audioTimings.json (read by LessonAudioBar and
BookReader).

## Setup (cloud workspace, paths as written: /home/claude)
    pip install --break-system-packages sherpa-onnx soundfile rapidfuzz numba camel-tools --no-deps
    pip install --break-system-packages cachetools emoji pyrsistent editdistance tqdm muddler dill future regex
    mkdir -p /home/claude/models /home/claude/camel && cd /home/claude/models
    curl -L -o vad.onnx https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/silero_vad.onnx
    curl -L https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-turbo.tar.bz2 | tar xj
    cd /home/claude/camel
    curl -L -o db.zip https://github.com/CAMeL-Lab/camel-tools-data/releases/download/2022.03.21/morphology_db_calima-msa-r13-0.4.0.zip && unzip -o db.zip
    (MLE model: URL in https://raw.githubusercontent.com/CAMeL-Lab/camel-tools-data/main/catalogue-1.6.json,
     package disambig-mle-calima-msa-r13; unzip into /home/claude/camel/mle)
    Copy these scripts to /home/claude.

## Per lesson
1. Audio: the lesson's Arabic MP3 (URL in src/components/LessonAudioBar.tsx). The cloud
   workspace cannot reach utfs.io; download it on the Mac (built-in browser), then stage it.
2. python3 transcribe.py audio.mp3 lessonNN.jsonl      # ~15-s chunks, Whisper turbo, ~0.5x realtime on 2 cores
3. python3 align.py-style paragraph starts: wordtimes.py gives per-word times;
   python3 wordtimes.py src/data/lessons/NN.json lessonNN.jsonl audio.mp3 wordsNN.json
4. python3 build_readalong.py src/data/lessons/NN.json wordsNN.json /tmp public/readalong/<id>.json
5. Paragraph starts for audioTimings.json: first timed word of each paragraph, minus 1 s.
6. The transcript (lessonNN.jsonl) is a DRAFT for AK to correct; it is not a transcription.

## Known limits
- Word timing inside each ~15-s chunk is spread over voiced audio by character count: words can be ~1 s off; sentences hold.
- Glosses are CALIMA-MSA machine glosses; the card says so and links Hans Wehr / Lane (ejtaal.net).

## Checking a lesson against its recording (verify.py, refit.py)
verify.py's check: for every timed paragraph, are the paragraph's opening words
heard within a minute of its start time? A paragraph scoring under 0.2 (and no
better than random places in the recording) is wrong.
refit.py L PART AUDIO.flac TRANSCRIPT.jsonl... re-times one lesson part (0: its
own sūra's recording, 1: the next sūra's, stored +100000 s) and keeps only
paragraphs whose start the recording confirms (score >= 0.3), in increasing order.
Lesson 6's stretch of the al-Baqara tape (14,425–17,225 s) is too noisy to
confirm any paragraph: it has one start (¶0, 14,431 s) and no word highlighting.

## Lessons that run across several recordings (31–56)
From Lesson 31 most lessons cover two or more sūras, each its own recording.
A time t is in recording k = floor(t / 100000) after the lesson's own sūra
(LESSON_SURA in LessonAudioBar.tsx), at t mod 100000 seconds. LessonPlayer
loads AUDIO_MAP[LESSON_SURA[L] + k] when the reader reaches such a paragraph
and carries on into it when a recording ends.
For a lesson with no read-along yet: python3 newlesson.py L (glossary, no
times), then refit.py L k AUDIO.flac TRANSCRIPT.jsonl once per recording,
k = 0, 1, 2 … refit.py drops any time that would not rise with the paragraph.
