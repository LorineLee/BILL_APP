import { Stack } from 'expo-router';

export default function ModalsLayout() {
  return (
    <Stack
      screenOptions={{
        presentation: 'modal',
        headerShown: true,
      }}
    >
      <Stack.Screen
        name="add-transaction"
        options={{
          title: '添加交易',
        }}
      />
      <Stack.Screen
        name="add-account"
        options={{
          title: '添加账户',
        }}
      />
    </Stack>
  );
}





