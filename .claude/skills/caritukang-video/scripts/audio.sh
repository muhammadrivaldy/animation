#!/bin/bash
# caritukang video audio helper.
#   audio.sh vo   <in.mp3> <out.mp3>                 loudnorm VO to -15 LUFS / -1.5 dBTP (44.1 kHz mp3 192k)
#   audio.sh fast <vo_dir> <vo_fast_dir> <speed>     tempo every VO file by <speed> (pitch kept) for the Fast cut
#   audio.sh sfx  <raw.mp3> <out.mp3> <seconds>      strip leading silence, trim, fade out last 30%, peak -1 dBFS
set -euo pipefail
cmd=${1:-}; shift || true
case "$cmd" in
vo)
	ffmpeg -y -hide_banner -loglevel error -i "$1" -af "loudnorm=I=-15:TP=-1.5:LRA=11" -ar 44100 -c:a libmp3lame -b:a 192k "$2"
	echo "$2 $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$2")s" ;;
fast)
	mkdir -p "$2"
	for f in "$1"/*.mp3; do
		ffmpeg -y -hide_banner -loglevel error -i "$f" -af "atempo=$3" -ar 44100 -c:a libmp3lame -b:a 192k "$2/$(basename "$f")"
	done
	ls "$2" | wc -l | xargs echo "files tempo'd x$3:" ;;
sfx)
	L=$3; tmp=$(mktemp --suffix=.wav)
	st=$(awk "BEGIN{printf \"%.3f\", $L*0.7}"); d=$(awk "BEGIN{printf \"%.3f\", $L*0.3}")
	ffmpeg -y -hide_banner -loglevel error -i "$1" -af "silenceremove=start_periods=1:start_threshold=-50dB,atrim=0:$L,afade=t=out:st=$st:d=$d" "$tmp"
	mx=$(ffmpeg -hide_banner -nostats -i "$tmp" -af volumedetect -f null - 2>&1 | grep -o "max_volume: [-0-9.]*" | awk '{print $2}')
	g=$(awk "BEGIN{printf \"%.1f\", -1 - ($mx)}")
	ffmpeg -y -hide_banner -loglevel error -i "$tmp" -af "volume=${g}dB" -c:a libmp3lame -b:a 192k "$2"
	rm -f "$tmp"
	echo "$2 peak ${mx}dB gain ${g}dB $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$2")s" ;;
*) sed -n 2,6p "$0"; exit 1 ;;
esac
