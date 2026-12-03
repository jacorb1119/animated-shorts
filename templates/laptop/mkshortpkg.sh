#!/bin/bash
# usage: mkshortpkg.sh <FolderName> <videoDir under ~/walkie/src/videos> <CompositionId> <ExportName> <FramesConst> <mix.wav> <out_name>
# builds /mnt/user-data/outputs/Shorts/<FolderName>: a render package that uses the shared renderer in Documents\Shorts\node_modules
set -e
NAME=$1; VD=$2; COMP=$3; EXP=$4; FR=$5; MIX=$6; OUT=$7
P=/mnt/user-data/outputs/Shorts/$NAME; W=/mnt/user-data/outputs/WalkieRender
rm -rf $P; mkdir -p $P/src/videos/$VD $P/public $P/scripts
cp ~/walkie/src/videos/$VD/*.ts ~/walkie/src/videos/$VD/*.tsx $P/src/videos/$VD/
cp $MIX $P/public/mix.wav; cp $W/src/index.ts $W/tsconfig.json $P/
MAIN=$(grep -l "export const $EXP" $P/src/videos/$VD/*.tsx | head -1); MB=$(basename $MAIN .tsx)
cat > $P/src/Root.tsx <<R
import React from "react";
import { Composition } from "remotion";
import { $EXP, $FR } from "./videos/$VD/$MB";
export const RemotionRoot: React.FC = () => (
  <Composition id="$COMP" component={$EXP} durationInFrames={$FR} fps={30} width={1080} height={1920} />
);
R
sed -i 's/import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";/import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";/' $MAIN
sed -i 's#      <Captions />#      <Captions />\n      <Audio src={staticFile("mix.wav")} />#' $MAIN
grep -q 'staticFile("mix.wav")' $MAIN
sed "s/id: \"WalkieShort\"/id: \"$COMP\"/" $W/scripts/render-local.mjs > $P/scripts/render-local.mjs
mkbat() { # $1 file, $2 quality, $3 scale, $4 out
cat > $P/$1 <<B
@echo off
cd /d "%~dp0"
where node >nul 2>nul || ( echo Install Node.js from https://nodejs.org first. & start https://nodejs.org & pause & exit /b 1 )
if not exist "..\\node_modules" ( echo First double-click ..\\setup_once.bat in the Shorts folder - only once. & pause & exit /b 1 )
set QUALITY=$2
set SCALE=$3
node scripts\\render-local.mjs out\\$4.mp4
if errorlevel 1 ( echo Render failed - see the messages above. & pause & exit /b 1 )
start "" out
pause
B
sed -i 's/$/\r/' $P/$1; }
mkbat draft.bat draft 0.5 ${OUT}_DRAFT
mkbat render.bat final 1 ${OUT}_1080p
printf 'draft.bat  - quick half-size preview -> out\\%s_DRAFT.mp4\r\nrender.bat - full 1080x1920 final with sound + captions -> out\\%s_1080p.mp4\r\nUses the shared renderer in Documents\\Shorts (run ..\\setup_once.bat once).\r\n' $OUT $OUT > $P/README.txt
find $P -type f | wc -l
