# Lesson sources and tools

Everything needed to add lessons to the site. The site itself does not use this folder.

- `src/` holds the lessons as plain text, one kind per file: `ex*.txt` example sentences, `ph7*.txt` phrases, `grammar.txt`, `read.txt`, `dl.txt` dialogues, `talk.txt` conversations for HSK 1 and 2 (their word lists set the order of new words), `pinyin.txt`, `qa.txt` spoken questions, `prompts.txt` writing and speaking tasks, `work.txt`, `exam.txt` HSK 3 tests, `z1.txt` tests for HSK 1 and 2, `x4`–`x7` and `y4`–`y7` tests for HSK 4 to 9. In notes and tasks, `~` separates English and Vietnamese.
- `prompts.txt` may only grow at the end. Learners' results are stored by line number.

## Setup

```
pip install pypinyin jieba numpy sherpa-onnx playwright     # and ffmpeg
```

`comp_strokes.json` holds the strokes for the "missing part" questions of HSK 2. A new character there needs its entry from the hanzi-writer-data package.

To record new sentences, unpack these two models into this folder (from the k2-fsa/sherpa-onnx releases):
`tts-models/kokoro-multi-lang-v1_1.tar.bz2` and `asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17.tar.bz2`.

## Adding lessons

Run inside this folder:

```
python3 clips.py unpack      # cut the recordings of the site into clips
# edit the files in src/
python3 build.py             # text to content.json and the list of recordings
python3 record.py            # record what is new
python3 pack.py              # write ../data/*.json
python3 clips.py pack        # join the recordings again
python3 finish.py            # new version marks in ../index.html, always last
```

`index.html` in the main folder is written by `finish.py` from `index.template.html`.

## Checks

Serve the main folder with `python3 -m http.server 8123`, then run `tests/ptest.py`, `tests/pright.py`, `tests/xtest.py h4 x4`, `tests/beginner_tests.py`, `tests/beginner_days.py` and `tests/gtest.py http://localhost:8123/`. `node tests/rules_test.js` checks the writing rules against every sentence of the course.
