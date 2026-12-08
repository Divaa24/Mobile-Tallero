// import "./global.css";
// import React from "react";
// import { SafeAreaProvider } from "react-native-safe-area-context";
// import AppNavigator from "./src/navigation/AppNavigator";

// export default function App() {
//   return (
//     <SafeAreaProvider>
//       <AppNavigator />
//     </SafeAreaProvider>
//   );
// }

import React, { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { RootStackParamList } from "./src/types/navigation";
import api, { unwrapData } from "./src/services/api";
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import MainTabNavigator from "./src/navigation/MainTabNavigator";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList | null>(null);

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      try {
        const [[, token], [, userRaw]] = await AsyncStorage.multiGet([
          "tallero_token",
          "tallero_user",
        ]);

        if (!token) {
          if (mounted) setInitialRoute("Login");
          return;
        }

        try {
          const res = await api.get("/auth/me");
          const payload = unwrapData(res);
          const profile = payload?.user || payload;
          if (profile && !userRaw) {
            await AsyncStorage.setItem("tallero_user", JSON.stringify(profile));
          }
          if (mounted) setInitialRoute("MainApp");
        } catch (err: any) {
          if (err?.response?.status === 401) {
            await AsyncStorage.multiRemove(["tallero_token", "tallero_user"]);
            if (mounted) setInitialRoute("Login");
          } else if (mounted) {
            setInitialRoute("MainApp");
          }
        }
      } catch {
        if (mounted) setInitialRoute("Login");
      }
    };

    restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  if (!initialRoute) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#F8FAFC",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator size="large" color="#1D4ED8" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="MainApp" component={MainTabNavigator} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}