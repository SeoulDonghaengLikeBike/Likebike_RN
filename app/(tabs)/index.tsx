import * as ImagePicker from "expo-image-picker";
import { useEffect, useRef, useState } from "react";
import { BackHandler, ToastAndroid, View } from "react-native";
import { WebView } from "react-native-webview";

export default function HomeScreen() {
  const webviewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const lastBackPressed = useRef<number | null>(null); // 마지막 뒤로가기 시간 기록

  const handleMessage = async (event) => {
    const message = event.nativeEvent.data;

    if (message === "openCamera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (permission.status !== "granted") {
        alert("카메라 권한이 필요합니다.");
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        quality: 0.7,
      });

      if (!result.canceled) {
        const photo = result.assets[0];
        if (webviewRef.current) {
          webviewRef.current.injectJavaScript(`
            window.dispatchEvent(new CustomEvent("cameraResult", { detail: ${JSON.stringify(
              photo
            )} }));
          `);
        }
      }
    }
  };

  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (canGoBack && webviewRef.current) {
          webviewRef.current.goBack();
          return true; // 웹뷰 뒤로가기 실행
        } else {
          const now = Date.now();
          if (lastBackPressed.current && now - lastBackPressed.current < 2000) {
            // 2초 이내 두 번 누르면 종료
            return false; // false 반환 → RN 앱 종료
          }

          lastBackPressed.current = now;
          ToastAndroid.show(
            "한 번 더 누르면 앱이 종료됩니다.",
            ToastAndroid.SHORT
          );
          return true; // 첫 번째 눌렀을 때는 종료 막고 토스트만
        }
      }
    );

    return () => backHandler.remove();
  }, [canGoBack]);

  return (
    <View style={{ flex: 1 }}>
      <WebView
        source={{ uri: "https://like-bike-front.vercel.app/" }}
        style={{ flex: 1 }}
        ref={webviewRef}
        onMessage={handleMessage}
        onNavigationStateChange={(navState) => setCanGoBack(navState.canGoBack)}
      />
    </View>
  );
}
