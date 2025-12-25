// src/components/ui/PlatformIcon.tsx

interface PlatformIconProps {
  platformId: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "emoji" | "initial" | "circle";
}

const PLATFORM_STYLES = {
  trendyol: {
    initial: "T",
    bgColor: "bg-gradient-to-br from-orange-500 to-orange-600",
    textColor: "text-white",
    emoji: "🛍️",
    name: "Trendyol",
  },
  hepsiburada: {
    initial: "H",
    bgColor: "bg-gradient-to-br from-orange-500 to-red-600",
    textColor: "text-white",
    emoji: "🛒",
    name: "Hepsiburada",
  },
  n11: {
    initial: "11",
    bgColor: "bg-gradient-to-br from-purple-500 to-purple-700",
    textColor: "text-white",
    emoji: "🏪",
    name: "N11",
  },
  amazon: {
    initial: "A",
    bgColor: "bg-gradient-to-br from-orange-400 to-yellow-500",
    textColor: "text-gray-900",
    emoji: "📦",
    name: "Amazon TR",
  },
  ciceksepeti: {
    initial: "Ç",
    bgColor: "bg-gradient-to-br from-pink-400 to-rose-500",
    textColor: "text-white",
    emoji: "🌸",
    name: "Çiçeksepeti",
  },
  gittigidiyor: {
    initial: "G",
    bgColor: "bg-gradient-to-br from-red-500 to-orange-600",
    textColor: "text-white",
    emoji: "🎯",
    name: "GittiGidiyor",
  },
};

const SIZE_CLASSES = {
  sm: {
    container: "w-8 h-8",
    text: "text-sm",
    emoji: "text-lg",
  },
  md: {
    container: "w-12 h-12",
    text: "text-xl",
    emoji: "text-2xl",
  },
  lg: {
    container: "w-16 h-16",
    text: "text-2xl",
    emoji: "text-4xl",
  },
  xl: {
    container: "w-20 h-20",
    text: "text-3xl",
    emoji: "text-5xl",
  },
};

export default function PlatformIcon({
  platformId,
  size = "md",
  variant = "initial", // Change default here: 'emoji', 'initial', or 'circle'
}: PlatformIconProps) {
  const platform =
    PLATFORM_STYLES[platformId.toLowerCase() as keyof typeof PLATFORM_STYLES];
  const sizeClass = SIZE_CLASSES[size];

  if (!platform) {
    return (
      <div
        className={`${sizeClass.container} rounded-lg bg-gray-200 flex items-center justify-center`}
      >
        <span className={sizeClass.text}>?</span>
      </div>
    );
  }

  // VARIANT 1: Just emoji (current style)
  if (variant === "emoji") {
    return (
      <div
        className={`${sizeClass.container} flex items-center justify-center`}
      >
        <span className={sizeClass.emoji}>{platform.emoji}</span>
      </div>
    );
  }

  // VARIANT 2: Colored initial badge (professional)
  if (variant === "initial") {
    return (
      <div
        className={`
        ${sizeClass.container}
        ${platform.bgColor}
        ${platform.textColor}
        rounded-lg
        flex items-center justify-center
        font-bold
        shadow-lg
        ${sizeClass.text}
      `}
      >
        {platform.initial}
      </div>
    );
  }

  // VARIANT 3: Emoji in colored circle (mix of both)
  if (variant === "circle") {
    return (
      <div
        className={`
        ${sizeClass.container}
        ${platform.bgColor}
        rounded-full
        flex items-center justify-center
        shadow-lg
      `}
      >
        <span
          className="text-white filter brightness-125"
          style={{
            fontSize:
              size === "sm"
                ? "1rem"
                : size === "md"
                ? "1.5rem"
                : size === "lg"
                ? "2rem"
                : "2.5rem",
          }}
        >
          {platform.emoji}
        </span>
      </div>
    );
  }

  return null;
}

// Export platform data for use in other components
export { PLATFORM_STYLES };
