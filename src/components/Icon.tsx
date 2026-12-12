import React from "react";
import MaterialDesignIcons from "@react-native-vector-icons/material-design-icons";
import type { ComponentProps } from "react";

type MdiName = ComponentProps<typeof MaterialDesignIcons>["name"];

export function Icon({
  name,
  size = 20,
  color,
}: {
  name: MdiName;
  size?: number;
  color: string;
}) {
  return <MaterialDesignIcons name={name} size={size} color={color} />;
}

export type { MdiName };
