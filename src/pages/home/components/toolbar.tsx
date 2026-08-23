import { Stack } from "expo-router";

export function HomeToolbar() {
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon="gearshape" />
    </Stack.Toolbar>
  );
}
