import React, { useState } from "react";
import { Image, LayoutChangeEvent, StyleSheet, Text, View } from "react-native";
import { DetectedIngredient } from "../types";

interface XRayImageProps {
  uri: string;
  ingredients: DetectedIngredient[];
}

function getBoxColor(ing: DetectedIngredient): { border: string; fill: string } {
  if (ing.flagSeverity === "high") {
    return { border: "#dc2626", fill: "rgba(220, 38, 38, 0.22)" };
  }
  if (ing.flagSeverity === "moderate" || ing.flagSeverity === "review") {
    return { border: "#d97706", fill: "rgba(217, 119, 6, 0.22)" };
  }
  return { border: "#059669", fill: "rgba(5, 150, 105, 0.16)" };
}

export function XRayImage({ uri, ingredients }: XRayImageProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ width, height });
  };

  return (
    <View>
      <View style={styles.container} onLayout={onLayout}>
        <Image source={{ uri }} style={styles.image} resizeMode="contain" />
        {size.width > 0 &&
          size.height > 0 &&
          ingredients.map((ing, idx) => {
            if (!ing.bbox) return null;
            const color = getBoxColor(ing);
            return (
              <View
                key={`${ing.canonicalName}-${idx}`}
                style={[
                  styles.box,
                  {
                    left: ing.bbox.x * size.width,
                    top: ing.bbox.y * size.height,
                    width: Math.max(12, ing.bbox.w * size.width),
                    height: Math.max(12, ing.bbox.h * size.height),
                    borderColor: color.border,
                    backgroundColor: color.fill,
                  },
                ]}
              />
            );
          })}
      </View>
      <View style={styles.legendRow}>
        <Text style={[styles.legendItem, { color: "#dc2626" }]}>Red: Clash / High Risk</Text>
        <Text style={[styles.legendItem, { color: "#d97706" }]}>Amber: Moderate / Review</Text>
        <Text style={[styles.legendItem, { color: "#059669" }]}>Green: Matched</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 240,
    backgroundColor: "#0f172a",
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  box: {
    position: "absolute",
    borderWidth: 2,
    borderRadius: 4,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    paddingHorizontal: 2,
  },
  legendItem: {
    fontSize: 11,
    fontWeight: "600",
  },
});
