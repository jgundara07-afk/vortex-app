#!/usr/bin/env bash
set -euo pipefail

# Some minimal Linux sandboxes do not ship the shared libraries, EGL stack or a
# fontconfig file that browsers need. If they were staged in /tmp/pwlibs, expose
# them to the browser processes. On a normal machine this block does nothing.
if [ -d /tmp/pwlibs/usr/lib/x86_64-linux-gnu ]; then
  export LD_LIBRARY_PATH="/tmp/pwlibs/usr/lib/x86_64-linux-gnu:/tmp/pwlibs/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
  if [ -f /tmp/pwlibs/fonts.conf ]; then
    export FONTCONFIG_FILE=/tmp/pwlibs/fonts.conf
  fi
  # WebKit's minimal build reaches HTTPS (web fonts) through the GLib TLS module.
  # Load only that module: the optional GNOME proxy module asks for GSettings schemas.
  if [ -f /tmp/pwlibs/usr/lib/x86_64-linux-gnu/gio/modules/libgiognutls.so ]; then
    mkdir -p /tmp/pwlibs/gio-tls
    ln -sf /tmp/pwlibs/usr/lib/x86_64-linux-gnu/gio/modules/libgiognutls.so /tmp/pwlibs/gio-tls/libgiognutls.so
    export GIO_EXTRA_MODULES=/tmp/pwlibs/gio-tls
  fi

  # Playwright's WebKit wrapper resets LD_LIBRARY_PATH to its own sys/lib folder.
  # Link the staged libraries there so the wrapper can find them.
  for webkit_dir in "$HOME"/.cache/ms-playwright/webkit-*/minibrowser-*; do
    [ -d "$webkit_dir" ] || continue
    mkdir -p "$webkit_dir/sys/lib"
    for lib_dir in /tmp/pwlibs/usr/lib/x86_64-linux-gnu /tmp/pwlibs/lib/x86_64-linux-gnu; do
      [ -d "$lib_dir" ] || continue
      for lib in "$lib_dir"/*; do
        base=$(basename "$lib")
        [ -e "$webkit_dir/sys/lib/$base" ] || ln -s "$lib" "$webkit_dir/sys/lib/$base"
      done
    done
  done

  # WebKit's headless WPE build needs an EGL display. With no GPU in the sandbox,
  # use Mesa's software driver on the surfaceless platform.
  if [ -d /tmp/pwlibs/usr/lib/x86_64-linux-gnu/dri ] && [ -f /tmp/pwlibs/usr/share/glvnd/egl_vendor.d/50_mesa.json ]; then
    export PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1
    export LIBGL_ALWAYS_SOFTWARE=1
    export GALLIUM_DRIVER=llvmpipe
    export EGL_PLATFORM=surfaceless
    export __EGL_VENDOR_LIBRARY_FILENAMES=/tmp/pwlibs/usr/share/glvnd/egl_vendor.d/50_mesa.json
    export LIBGL_DRIVERS_PATH=/tmp/pwlibs/usr/lib/x86_64-linux-gnu/dri
  fi
fi

exec npx playwright test "$@"
