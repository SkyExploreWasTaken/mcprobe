@echo off
set "LOCAL_NODE=%~dp0.runtime\node\node.exe"
if exist "%LOCAL_NODE%" (
  "%LOCAL_NODE%" "%~dp0bin\mcprobe.js" %*
) else (
  node "%~dp0bin\mcprobe.js" %*
)
