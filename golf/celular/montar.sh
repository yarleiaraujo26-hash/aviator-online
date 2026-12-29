#!/usr/bin/env bash
# Gera o aplicativo Android em celular/tacada-real.apk.
# Precisa de Node 22, Java 21 e do Android SDK (ANDROID_HOME) com platforms;android-36 e build-tools;36.0.0.
# A assinatura usa a chave de CHAVE (padrão: celular/tacada-real.keystore). Guarde esse arquivo: sem ele não dá para
# atualizar o aplicativo por cima do que já está instalado. Se não existir, uma chave nova é criada.
set -euo pipefail
cd "$(dirname "$0")"
CHAVE="${CHAVE:-$PWD/tacada-real.keystore}"
SENHA="${SENHA:-tacadareal}"
VERSAO="${VERSAO:-$(git rev-list --count HEAD 2>/dev/null || echo 1)}"
(cd .. && node build.mjs)
npm install --no-audit --no-fund
mkdir -p www
cp ../../public/golf.html www/index.html
[ -d android ] || npx cap add android
npx cap sync android
A=android/app/src/main
cp MainActivity.java $A/java/com/tacadareal/jogo/MainActivity.java
cp -r res/. $A/res/
python3 - "$A" "$VERSAO" <<'P'
import re, sys
a, v = sys.argv[1:]
open(a + '/res/values/ic_launcher_background.xml', 'w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#79C63F</color></resources>\n')
g = 'android/app/build.gradle'
s = open(g).read()
s = re.sub(r'versionCode \d+', 'versionCode ' + v, s)
s = re.sub(r'versionName "[^"]*"', 'versionName "1.%s"' % v, s)
open(g, 'w').write(s)
P
[ -f "$CHAVE" ] || keytool -genkeypair -keystore "$CHAVE" -storepass "$SENHA" -keypass "$SENHA" -alias tacada -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Tacada Real"
(cd android && chmod +x gradlew && ${GRADLE:-./gradlew} --no-daemon -q assembleRelease)
B="$ANDROID_HOME/build-tools/36.0.0"
"$B/zipalign" -f -p 4 android/app/build/outputs/apk/release/app-release-unsigned.apk tacada-real.apk
"$B/apksigner" sign --ks "$CHAVE" --ks-pass "pass:$SENHA" --ks-key-alias tacada tacada-real.apk
"$B/apksigner" verify tacada-real.apk
ls -lh tacada-real.apk
