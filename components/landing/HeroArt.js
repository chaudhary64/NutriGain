import Image from "next/image";

const illustrations = {
  home: ["bowl", "gym"],
  login: ["toast", "runner"],
  register: ["groceries", "kettlebell"],
  onboarding: ["kitchen-scale", "target"],
};

export default function Art({ variant = "home" }) {
  const [food, fitness] = illustrations[variant];
  return (
    <div className="ng-art" aria-hidden="true">
      <Image
        className="ng-bowl"
        src={`/nutrigain/${food}.webp`}
        width={800}
        height={800}
        alt=""
        unoptimized
        priority
      />
      <Image
        className="ng-gym"
        src={`/nutrigain/${fitness}.webp`}
        width={800}
        height={variant === "home" ? 789 : 800}
        alt=""
        unoptimized
        priority
      />
      <i className="ng-spot ng-berry" />
      <i className="ng-spot ng-banana" />
      <svg
        className="ng-rays"
        viewBox="0 0 68 52"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M8 28 16 6M22 35 49 8M31 46 62 38" />
      </svg>
      <svg
        className="ng-swoop"
        viewBox="0 0 128 78"
        stroke="currentColor"
        strokeWidth="3.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M122 6C123 45 58 61 58 33C58 6 102 55 18 67M34 48 12 68 39 74" />
      </svg>
      <svg className="ng-star" viewBox="0 0 42 46" fill="currentColor">
        <path d="M20 0Q24 20 42 22Q22 25 20 46Q17 25 0 24Q17 21 20 0Z" />
      </svg>
    </div>
  );
}

export function Underline() {
  return (
    <svg viewBox="0 0 245 18" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 15Q84 -6 229 5L244 10Q126 2 6 18Z" fill="currentColor" />
    </svg>
  );
}
