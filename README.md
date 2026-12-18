# Khmer Calendar

ប្រតិទិនខ្មែរសម្រាប់ Windows និង Mac (Electron) ដែលបង្ហាញថ្ងៃចន្ទគតិ ថ្ងៃឈប់សម្រាក និងការងាររបស់អ្នកលើ wallpaper ហើយ sync ការងារតាមគណនី Google។

## ទាញយក

សូមទាញយកពី [Releases](../../releases/latest)៖

- **Windows:** `Khmer-Calendar-Setup-Windows.exe`
- **Mac (M1–M4):** `Khmer-Calendar-Mac-AppleChip.zip`
- **Mac (Intel):** `Khmer-Calendar-Mac-Intel.zip`

ចាប់ពីកំណែ 3.6.0 កម្មវិធីនឹងពិនិត្យ និងទាញយកកំណែថ្មីពី Releases ដោយខ្លួនឯង។

## Build

```
npm install
node build.mjs                                   # bundle renderer
npx electron-builder --win --x64 --dir           # Windows -> dist/win-unpacked
cp build/icon.ico dist/win-unpacked/app.ico
makensis installer.nsi                           # Windows installer
npx electron-builder --mac --arm64 --x64 --dir   # Mac apps
```

## ចេញកំណែថ្មី (auto-update)

1. ដំឡើងលេខកំណែក្នុង `package.json` និង `installer.nsi`។
2. Build ឯកសារទាំងបី (ឈ្មោះត្រូវតែដូចខាងលើ)។
3. បង្កើត GitHub Release ដែលមាន tag `vX.Y.Z` ដាក់ឯកសារទាំងបី ហើយក្នុងអត្ថបទ release សរសេរមួយបន្ទាត់សម្រាប់ឯកសារនីមួយៗ៖
   `sha256 <ឈ្មោះឯកសារ>: <hash>`
