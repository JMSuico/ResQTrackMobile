import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { Camera } from 'expo-camera';
import * as Location from 'expo-location';
import { NativeWebViewFrame } from './src/NativeWebViewFrame';
import {
  buildSignInUrl,
  normalizeOrigin,
  PORTAL_PRESETS
} from './src/mobilePortalGuard';

const DEFAULT_BASE_URL = PORTAL_PRESETS[0].baseUrl;

export default function App() {
  const [baseUrl, setBaseUrl] = useState<string>(DEFAULT_BASE_URL);
  const [draftUrl, setDraftUrl] = useState<string>(DEFAULT_BASE_URL);
  const [showServerBar, setShowServerBar] = useState<boolean>(false);
  const [sessionNonce, setSessionNonce] = useState<number>(0);
  const [clearStorageOnLoad, setClearStorageOnLoad] = useState<boolean>(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const allowedOrigin = useMemo(() => normalizeOrigin(baseUrl), [baseUrl]);
  const signInUrl = useMemo(() => buildSignInUrl(baseUrl), [baseUrl]);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      void Camera.requestCameraPermissionsAsync();
      void Location.requestForegroundPermissionsAsync();
    }
  }, []);

  const handleApplyUrl = useCallback((nextRawUrl: string) => {
    const normalized = normalizeOrigin(nextRawUrl);
    setBaseUrl(normalized);
    setDraftUrl(normalized);
    setClearStorageOnLoad(false);
    setLoadError(null);
    setSessionNonce((n) => n + 1);
    setShowServerBar(false);
  }, []);

  const handleSignOut = useCallback(() => {
    void fetch(`${allowedOrigin}/api/logout`, {
      method: 'POST',
      credentials: 'include'
    }).catch(() => undefined);

    setIsAuthenticated(false);
    setClearStorageOnLoad(true);
    setLoadError(null);
    setSessionNonce((n) => n + 1);
  }, [allowedOrigin]);

  const handleRetry = useCallback(() => {
    setClearStorageOnLoad(false);
    setLoadError(null);
    setSessionNonce((n) => n + 1);
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topBar}>
        <View style={styles.brandGroup}>
          <Text style={styles.brandTitle}>ResQTrack Mobile</Text>
          <Text style={styles.brandSubtitle}>
            {isAuthenticated ? 'Signed In' : 'Sign In Portal'} ({allowedOrigin.replace(/^https?:\/\//, '')})
          </Text>
        </View>

        <View style={styles.actionGroup}>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => setShowServerBar((prev) => !prev)}
          >
            <Text style={styles.secondaryButtonText}>
              {showServerBar ? 'Close' : 'Server'}
            </Text>
          </Pressable>

          <Pressable style={styles.signOutButton} onPress={handleSignOut}>
            <Text style={styles.signOutButtonText}>Sign Out</Text>
          </Pressable>
        </View>
      </View>

      {showServerBar && (
        <View style={styles.serverBar}>
          <View style={styles.presetRow}>
            {PORTAL_PRESETS.map((preset) => (
              <Pressable
                key={preset.id}
                style={[
                  styles.presetChip,
                  allowedOrigin === preset.baseUrl && styles.presetChipActive
                ]}
                onPress={() => handleApplyUrl(preset.baseUrl)}
              >
                <Text
                  style={[
                    styles.presetChipText,
                    allowedOrigin === preset.baseUrl && styles.presetChipTextActive
                  ]}
                >
                  {preset.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.customUrlRow}>
            <TextInput
              value={draftUrl}
              onChangeText={setDraftUrl}
              placeholder="http://192.168.254.131:1998 or https://..."
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.urlInput}
            />
            <Pressable
              style={styles.applyButton}
              onPress={() => handleApplyUrl(draftUrl)}
            >
              <Text style={styles.applyButtonText}>Connect</Text>
            </Pressable>
          </View>
        </View>
      )}

      <NativeWebViewFrame
        signInUrl={signInUrl}
        allowedOrigin={allowedOrigin}
        sessionNonce={sessionNonce}
        clearStorageOnLoad={clearStorageOnLoad}
        isLoading={isLoading}
        loadError={loadError}
        onLoadingChange={setIsLoading}
        onErrorChange={setLoadError}
        onAuthRouteChange={setIsAuthenticated}
        onRetry={handleRetry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F1EA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFBF7',
    borderBottomWidth: 1,
    borderBottomColor: '#D8C1B5',
    gap: 8
  },
  brandGroup: {
    flex: 1
  },
  brandTitle: {
    color: '#670626',
    fontSize: 15,
    fontWeight: '800'
  },
  brandSubtitle: {
    color: '#7A4E59',
    fontSize: 11,
    fontWeight: '600'
  },
  actionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  secondaryButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#670626',
    backgroundColor: '#F7F1EA'
  },
  secondaryButtonText: {
    color: '#670626',
    fontSize: 12,
    fontWeight: '700'
  },
  signOutButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#670626'
  },
  signOutButtonText: {
    color: '#FFFBF7',
    fontSize: 12,
    fontWeight: '700'
  },
  serverBar: {
    padding: 10,
    backgroundColor: '#E9D9D0',
    borderBottomWidth: 1,
    borderBottomColor: '#D8C1B5',
    gap: 8
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  presetChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#670626',
    backgroundColor: '#FFFBF7'
  },
  presetChipActive: {
    backgroundColor: '#670626'
  },
  presetChipText: {
    color: '#670626',
    fontSize: 11,
    fontWeight: '700'
  },
  presetChipTextActive: {
    color: '#FFFBF7'
  },
  customUrlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  urlInput: {
    flex: 1,
    backgroundColor: '#FFFBF7',
    borderWidth: 1,
    borderColor: '#D8C1B5',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    color: '#2B010E'
  },
  applyButton: {
    backgroundColor: '#670626',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8
  },
  applyButtonText: {
    color: '#FFFBF7',
    fontSize: 12,
    fontWeight: '700'
  }
});
