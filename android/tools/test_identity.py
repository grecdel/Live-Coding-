"""Compare the two official tool dumps before exporting a disposable test build."""
from pathlib import Path
import json
import re
import sys
import xml.etree.ElementTree as ET

def verify(folder, version):
    android = '{http://schemas.android.com/apk/res/android}'
    app = 'io.github.grecdel.pulsecode.schooltest'
    launcher = 'io.github.grecdel.pulsecode.MainActivity'
    manifest = ET.parse(folder / 'manifest.xml').getroot()
    sdk = manifest.find('uses-sdk')
    activity = manifest.find('application/activity')
    if (manifest.get('package') != app or
            manifest.get(android + 'versionCode') != str(version['code']) or
            manifest.get(android + 'versionName') != version['version'] or
            sdk is None or sdk.get(android + 'minSdkVersion') != '24' or
            sdk.get(android + 'targetSdkVersion') != '36' or
            activity is None or activity.get(android + 'name') != launcher or
            manifest.find('application').get(android + 'label') != 'Pulse École · Test' or
            [p.get(android + 'name') for p in manifest.findall('uses-permission')] != ['android.permission.INTERNET'] or
            activity.get(android + 'exported') != 'true'):
        raise ValueError('AAB identity mismatch')
    lines = (folder / 'badging.txt').read_text().splitlines()
    values = dict(re.findall(r"(\w+)='([^']*)'", lines[0]))
    if (values.get('name') != app or values.get('versionCode') != str(version['code']) or
            values.get('versionName') != version['version'] or
            "minSdkVersion:'24'" not in lines or "targetSdkVersion:'36'" not in lines or
            "application-label:'Pulse École · Test'" not in lines or
            [s for s in lines if s.startswith('uses-permission:')] != ["uses-permission: name='android.permission.INTERNET'"] or
            not any(s.startswith(f"launchable-activity: name='{launcher}'") for s in lines)):
        raise ValueError('APK identity mismatch')
    print('AAB + APK', app, version['version'], version['code'], 'API 24–36')

if __name__ == '__main__':
    verify(Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text()))
