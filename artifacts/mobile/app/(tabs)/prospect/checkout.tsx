import { useLocalSearchParams } from "expo-router";
import React from "react";

import CheckoutFlow from "@/components/CheckoutFlow";

export default function CheckoutScreen() {
  const { coachId } = useLocalSearchParams<{ coachId: string }>();
  return <CheckoutFlow coachId={coachId} />;
}
