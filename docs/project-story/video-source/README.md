# How the first three videos were made

Kept so that scenes can be reused. To render one: put its `page.html` and `script.mjs` in one folder with the shared
files next to this README, make the folders `audio` and `frames`, and run:

```bash
node script.mjs && python3 sound.py && afconvert -f m4af -d aac -b 96000 voice.wav voice.m4a
node record.mjs
swiftc -O encode.swift -o encode && ./encode
```

It needs a Mac, Node and Chrome. The `road-sensors` and `how-the-lights-learned` videos were made with the
`explainer-video` skill on Igor's Mac instead: `render.sh story.py all`.

`new-look` also uses the skill, with recordings of the running app. Start both servers, then:

```bash
for scene in city ride rescue compare; do node film.mjs /tmp/film $scene; done
FILM=/tmp/film bash SKILL/scripts/render.sh story.py all
```

## The film at the top of the README (`film`)

`film.mjs` gives the app its own clock. Every picture is drawn in full, however long that takes, so the camera never stutters. Each shot has its own
server and its own browser. That needs a server that takes its port from `PORT`; build it without changing the code:

```bash
cd backend && sed 's/log.Println("listening on :8080")/port := os.Getenv("PORT")/; s/ListenAndServe(":8080"/ListenAndServe("127.0.0.1:"+port/' main.go > /tmp/main.go
echo "{\"Replace\":{\"$PWD/main.go\":\"/tmp/main.go\"}}" > /tmp/overlay.json && go build -overlay /tmp/overlay.json -o /tmp/server .
```

Start the app, then run this in `film`, with the Python of the `explainer-video` skill:

```bash
bash SKILL/scripts/render.sh story.py voice && mkdir -p /tmp/film && mv story-out /tmp/film/voice
SERVER=/tmp/server node film.mjs /tmp/film          # all shots, or name some; --stills for four pictures each
python music.py /tmp/film/voice/t.json /tmp/film/music.wav 76.1
python cut.py /tmp/film /tmp/film/check.jpg --check # one picture per shot and caption
python cut.py /tmp/film film.mp4 && bash small.sh film.mp4
```
