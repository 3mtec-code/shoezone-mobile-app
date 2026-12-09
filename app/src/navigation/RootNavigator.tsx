import React, { useEffect } from 'react';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator, NativeStackScreenProps } from '@react-navigation/native-stack';
import { LoadingView } from '@/components/common/LoadingView';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { useAuth } from '@/context/AuthContext';
import { AdminDrawer } from '@/navigation/AdminDrawer';
import { AuthStack } from '@/navigation/AuthStack';
import { CustomerTabs } from '@/navigation/CustomerTabs';
import { RootStackParamList } from '@/types/navigation';

const RootStack = createNativeStackNavigator<RootStackParamList>();

export const rootNavigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToAuth(): void {
  if (rootNavigationRef.isReady()) {
    rootNavigationRef.navigate('AuthModal');
  }
}

const AuthModalWrapper: React.FC<
  NativeStackScreenProps<RootStackParamList, 'AuthModal'>
> = ({ navigation }) => {
  const { user, role } = useAuth();

  useEffect(() => {
    if (user && role === 'customer' && navigation.canGoBack()) {
      navigation.goBack();
    }
  }, [navigation, role, user]);

  return <AuthStack />;
};

export const RootNavigator: React.FC = () => {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <GradientBackground>
        <LoadingView message="Restoring ShoeZone session..." />
      </GradientBackground>
    );
  }

  return (
    <NavigationContainer ref={rootNavigationRef}>
      {user && role === 'admin' ? (
        <AdminDrawer />
      ) : (
        <RootStack.Navigator screenOptions={{ headerShown: false }}>
          <RootStack.Screen name="CustomerMain" component={CustomerTabs} />
          <RootStack.Screen
            name="AuthModal"
            component={AuthModalWrapper}
            options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
          />
        </RootStack.Navigator>
      )}
    </NavigationContainer>
  );
};
