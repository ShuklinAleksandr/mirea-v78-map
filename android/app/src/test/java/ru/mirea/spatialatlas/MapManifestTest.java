package ru.mirea.spatialatlas;

import static org.junit.Assert.assertEquals;

import java.io.File;
import javax.xml.parsers.DocumentBuilderFactory;
import org.junit.Before;
import org.junit.Test;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

/** Host-side checks of the app module's manifest, independent of an SDK device. */
public class MapManifestTest {
    private static final String ANDROID = "http://schemas.android.com/apk/res/android";
    private Document manifest;

    @Before
    public void readManifest() throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setNamespaceAware(true);
        manifest = factory.newDocumentBuilder().parse(new File("src/main/AndroidManifest.xml"));
    }

    private static Element named(Element parent, String tag, String name) {
        NodeList nodes = parent.getElementsByTagName(tag);
        for (int i = 0; i < nodes.getLength(); i++) {
            Element candidate = (Element) nodes.item(i);
            if (name.equals(candidate.getAttributeNS(ANDROID, "name"))) return candidate;
        }
        throw new AssertionError("Missing " + tag + " " + name);
    }

    @Test
    public void mapLinksReachTheExistingActivity() {
        Element activity = named(manifest.getDocumentElement(), "activity", ".MainActivity");
        assertEquals("true", activity.getAttributeNS(ANDROID, "exported"));
        assertEquals("singleTask", activity.getAttributeNS(ANDROID, "launchMode"));

        Element view = named(activity, "action", "android.intent.action.VIEW");
        Element filter = (Element) view.getParentNode();
        named(filter, "category", "android.intent.category.DEFAULT");
        named(filter, "category", "android.intent.category.BROWSABLE");
        NodeList data = filter.getElementsByTagName("data");
        assertEquals(1, data.getLength());
        Element uri = (Element) data.item(0);
        assertEquals("mireamap", uri.getAttributeNS(ANDROID, "scheme"));
        assertEquals("map", uri.getAttributeNS(ANDROID, "host"));
    }

    @Test
    public void gpsExportUsesAPrivateProviderWithTemporaryGrants() {
        Element provider = named(manifest.getDocumentElement(), "provider",
                "androidx.core.content.FileProvider");
        assertEquals("false", provider.getAttributeNS(ANDROID, "exported"));
        assertEquals("true", provider.getAttributeNS(ANDROID, "grantUriPermissions"));
        assertEquals("${applicationId}.fileprovider", provider.getAttributeNS(ANDROID, "authorities"));
        Element paths = named(provider, "meta-data", "android.support.FILE_PROVIDER_PATHS");
        assertEquals("@xml/file_paths", paths.getAttributeNS(ANDROID, "resource"));
    }
}
