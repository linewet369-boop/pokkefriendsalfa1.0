@echo off
title POKKEFRIENDS: Aventura en Pokkelandia
echo.
echo  =====================================================
echo   POKKEFRIENDS: AVENTURA EN POKKELANDIA (ROSTREMKRAN)
echo   Episodio 1 - El Garage de Castelli
echo  =====================================================
echo.
echo  Iniciando servidor local para ES6 Modules...
echo  (Si aparece un error de Node.js, abre el index.html
echo   con Chrome usando: --allow-file-access-from-files)
echo.

:: Intentar con npx serve (Node.js)
where npx >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo  Usando npx serve...
    start "" "http://localhost:3000"
    npx serve -p 3000 "%~dp0"
    goto :done
)

:: Intentar con python http.server
where python >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo  Usando Python http.server...
    start "" "http://localhost:8080"
    python -m http.server 8080 --directory "%~dp0"
    goto :done
)

:: Intentar con python3
where python3 >nul 2>&1
if %ERRORLEVEL% == 0 (
    echo  Usando Python3 http.server...
    start "" "http://localhost:8080"
    python3 -m http.server 8080 --directory "%~dp0"
    goto :done
)

:: Fallback: abrir directo (funciona si Chrome tiene --allow-file-access-from-files)
echo  No se encontro Node.js ni Python.
echo  Abriendo index.html directamente (puede haber error de CORS con ES6 modules).
echo  RECOMENDADO: Instalar Node.js y ejecutar este .bat de nuevo.
echo.
start "" "%~dp0index.html"

:done
pause
