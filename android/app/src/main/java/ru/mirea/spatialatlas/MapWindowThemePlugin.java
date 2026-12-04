package ru.mirea.spatialatlas;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MapWindowTheme")
public class MapWindowThemePlugin extends Plugin {
    @PluginMethod
    public void apply(PluginCall call) {
        boolean dark = call.getBoolean("dark", false);
        getActivity().runOnUiThread(() -> {
            // SystemBars paints the native insets from this attribute when it sets icon contrast.
            getActivity().getTheme().applyStyle(dark ? R.style.MapWindowDark : R.style.MapWindowLight, true);
            call.resolve();
        });
    }
}
