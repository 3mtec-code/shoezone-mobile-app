import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useToast } from '@/context/ToastContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

interface OpenStreetMapPickerProps {
  latitude: number;
  longitude: number;
  editable?: boolean;
  height?: number;
  onSelectLocation?: (coords: Coordinates, resolvedAddress?: string) => void;
}

function buildLeafletHtml(lat: number, lng: number, editable: boolean): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #EAF8F0; }
    .leaflet-control-attribution { font-size: 9px !important; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', { zoomControl: true }).setView([${lat}, ${lng}], 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(map);

    var marker = L.marker([${lat}, ${lng}], { draggable: ${editable ? 'true' : 'false'} }).addTo(map);

    function emitPin(latlng) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'pin',
        latitude: Number(latlng.lat.toFixed(6)),
        longitude: Number(latlng.lng.toFixed(6))
      }));
    }

    if (${editable ? 'true' : 'false'}) {
      map.on('click', function(e) {
        marker.setLatLng(e.latlng);
        emitPin(e.latlng);
      });
      marker.on('dragend', function(e) {
        emitPin(e.target.getLatLng());
      });
    }
  </script>
</body>
</html>`;
}

async function reverseGeocodeOsm(lat: number, lon: number): Promise<string | undefined> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`,
      {
        headers: { 'User-Agent': 'ShoeZoneMobileApp/1.0' },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return undefined;
    const json = (await res.json()) as { display_name?: string };
    return json.display_name;
  } catch {
    return undefined;
  }
}

export const OpenStreetMapPicker: React.FC<OpenStreetMapPickerProps> = ({
  latitude,
  longitude,
  editable = true,
  height = 200,
  onSelectLocation,
}) => {
  const { showToast } = useToast();
  const [locating, setLocating] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [mapError, setMapError] = useState<boolean>(false);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const html = useMemo(
    () => buildLeafletHtml(latitude, longitude, editable),
    [latitude, longitude, editable]
  );

  const handleMessage = async (event: WebViewMessageEvent) => {
    if (!editable || !onSelectLocation) return;
    try {
      const payload = JSON.parse(event.nativeEvent.data) as {
        type?: string;
        latitude?: number;
        longitude?: number;
      };
      if (
        payload.type === 'pin' &&
        typeof payload.latitude === 'number' &&
        typeof payload.longitude === 'number'
      ) {
        const addr = await reverseGeocodeOsm(payload.latitude, payload.longitude);
        onSelectLocation(
          { latitude: payload.latitude, longitude: payload.longitude },
          addr
        );
      }
    } catch {
      // Ignore malformed WebView messages
    }
  };

  const handleUseMyGps = async () => {
    if (!editable || !onSelectLocation) return;
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showToast('Location permission denied. Tap on the map to pick manually.', 'error');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lon = Number(pos.coords.longitude.toFixed(6));
      const addr = await reverseGeocodeOsm(lat, lon);
      onSelectLocation({ latitude: lat, longitude: lon }, addr);
      showToast('Location pinned from GPS!', 'success');
    } catch {
      showToast('Could not fetch GPS. Tap on OpenStreetMap to drop a pin.', 'info');
    } finally {
      setLocating(false);
    }
  };

  const handleOpenExternalOsm = () => {
    const url = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
    void Linking.openURL(url);
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.topRow}>
        <View style={styles.titleRow}>
          <Ionicons name="map-outline" size={17} color={colors.primary} />
          <Text style={styles.label}>
            {editable ? 'Pin Delivery on OpenStreetMap' : 'Delivery Location (OpenStreetMap)'}
          </Text>
        </View>
        <View style={styles.actionsRow}>
          {editable && (
            <Pressable
              onPress={() => void handleUseMyGps()}
              disabled={locating}
              style={styles.pillBtn}
            >
              {locating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <Ionicons name="locate-outline" size={14} color={colors.primary} />
                  <Text style={styles.pillText}>My GPS</Text>
                </>
              )}
            </Pressable>
          )}
          <Pressable onPress={() => setExpanded(true)} style={styles.pillBtn}>
            <Ionicons name="expand-outline" size={14} color={colors.primary} />
            <Text style={styles.pillText}>Full Map</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.mapBox, { height }]}>
        {mapError ? (
          <View style={styles.offlineBox}>
            <Ionicons name="cloud-offline-outline" size={28} color={colors.textSecondary} />
            <Text style={styles.offlineTitle}>Map Tiles Unavailable</Text>
            <Text style={styles.offlineSub}>
              Internet is needed for OpenStreetMap tiles. Enter your delivery address above or tap Retry.
            </Text>
            <Pressable
              onPress={() => {
                setMapError(false);
                setReloadKey((k) => k + 1);
              }}
              style={styles.retryPill}
            >
              <Text style={styles.retryText}>Retry Map</Text>
            </Pressable>
          </View>
        ) : (
          <WebView
            key={reloadKey}
            originWhitelist={['*']}
            source={{ html }}
            onMessage={(e) => void handleMessage(e)}
            onError={() => setMapError(true)}
            onHttpError={() => setMapError(true)}
            javaScriptEnabled
            domStorageEnabled
            nestedScrollEnabled
            style={styles.webView}
          />
        )}
      </View>

      <View style={styles.coordsRow}>
        <Text style={styles.coordsText}>
          Lat {latitude.toFixed(4)}, Lng {longitude.toFixed(4)}
        </Text>
        <Pressable onPress={handleOpenExternalOsm}>
          <Text style={styles.osmLink}>Open in OpenStreetMap ↗</Text>
        </Pressable>
      </View>

      {/* Fullscreen Map Modal */}
      <Modal
        visible={expanded}
        animationType="slide"
        onRequestClose={() => setExpanded(false)}
      >
        <View style={styles.fullContainer}>
          <View style={[styles.fullHeader, shadow.card]}>
            <Text style={styles.fullTitle}>
              {editable ? 'Tap anywhere on OpenStreetMap' : 'Order Delivery Location'}
            </Text>
            <Pressable onPress={() => setExpanded(false)} style={styles.doneBtn}>
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </View>
          <WebView
            originWhitelist={['*']}
            source={{ html }}
            onMessage={(e) => void handleMessage(e)}
            javaScriptEnabled
            domStorageEnabled
            style={styles.webView}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    color: colors.text,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceMintCard,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  pillText: {
    fontFamily: fontFamily.semibold,
    fontSize: 11.5,
    color: colors.primary,
  },
  mapBox: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.mintTop,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  offlineBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 6,
  },
  offlineTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: 13.5,
    color: colors.text,
  },
  offlineSub: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  retryPill: {
    marginTop: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  retryText: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    color: colors.white,
  },
  coordsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  coordsText: {
    fontFamily: fontFamily.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  osmLink: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    color: colors.primary,
  },
  fullContainer: {
    flex: 1,
    backgroundColor: colors.white,
  },
  fullHeader: {
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 18,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fullTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text,
  },
  doneBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  doneText: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    color: colors.white,
  },
});
