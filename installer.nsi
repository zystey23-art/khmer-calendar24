Unicode true
!include "MUI2.nsh"
Name "Khmer Calendar"
OutFile "dist\Khmer-Calendar-Setup-Windows.exe"
InstallDir "$LOCALAPPDATA\Programs\Khmer Calendar"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!define MUI_ICON "build\icon.ico"
!define MUI_UNICON "build\icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Khmer Calendar.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Open Khmer Calendar now"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "3.6.0.0"
VIAddVersionKey "ProductName" "Khmer Calendar"
VIAddVersionKey "FileDescription" "Khmer Calendar Setup"
VIAddVersionKey "FileVersion" "3.6.0"
VIAddVersionKey "LegalCopyright" "MIT"

Section "Install"
  nsExec::Exec 'taskkill /IM "Khmer Calendar.exe" /F'
  Sleep 800
  SetOutPath "$INSTDIR"
  File /r "dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$DESKTOP\Khmer Calendar.lnk" "$INSTDIR\Khmer Calendar.exe" "" "$INSTDIR\app.ico"
  CreateDirectory "$SMPROGRAMS\Khmer Calendar"
  CreateShortCut "$SMPROGRAMS\Khmer Calendar\Khmer Calendar.lnk" "$INSTDIR\Khmer Calendar.exe" "" "$INSTDIR\app.ico"
  CreateShortCut "$SMPROGRAMS\Khmer Calendar\Uninstall Khmer Calendar.lnk" "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KhmerCalendar" "DisplayName" "Khmer Calendar"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KhmerCalendar" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KhmerCalendar" "DisplayIcon" "$INSTDIR\app.ico"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KhmerCalendar" "DisplayVersion" "3.6.0"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KhmerCalendar" "Publisher" "Khmer Calendar"
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KhmerCalendar" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KhmerCalendar" "NoRepair" 1
SectionEnd

; auto-update runs this installer with /S: open the app again when it is done
Function .onInstSuccess
  IfSilent 0 +2
  Exec '"$INSTDIR\Khmer Calendar.exe"'
FunctionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM "Khmer Calendar.exe" /F'
  Sleep 800
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Khmer Calendar"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "electron.app.Khmer Calendar"
  Delete "$DESKTOP\Khmer Calendar.lnk"
  RMDir /r "$SMPROGRAMS\Khmer Calendar"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\KhmerCalendar"
SectionEnd
