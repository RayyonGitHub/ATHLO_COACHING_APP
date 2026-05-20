import { useLocalSearchParams } from "expo-router";
import React from "react";

import InviteCheckoutFlow from "@/components/InviteCheckoutFlow";

export default function InviteCheckoutScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  return <InviteCheckoutFlow inviteToken={token ?? ""} />;
}
