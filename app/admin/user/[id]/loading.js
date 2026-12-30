import "./member.css";
import { Sk, SkFrame } from "@/components/Skeleton";

/**
 * One member's record, before their logs and split have arrived.
 *
 * The page has a fixed order once loaded — identity, four figures, two
 * summary bands, two charts side by side, then the log ledger — so the
 * placeholder reserves that order rather than guessing at content. The charts
 * keep their 280px plot height, which is the largest single shift the real
 * render could otherwise cause.
 */
function AdminUserSkeleton() {
  return (
    <SkFrame label="Loading this member's record">
      <div className="m-sk-card" style={{ marginBottom: 20 }}>
        <div className="m-sk-id">
          <Sk w={56} h={56} r={12} />
          <div className="m-sk-head-l">
            <Sk w={136} h={20} r={4} />
            <Sk w={198} h={11} r={3} />
            <Sk w={142} h={9} r={3} />
          </div>
        </div>
      </div>

      {/* Days logged, streak, average calories, average protein. */}
      <div className="m-sk-stats">
        {[0, 1, 2, 3].map((i) => (
          <div className="m-sk-card" key={i}>
            <Sk w={i === 2 ? 94 : 84} h={9} r={3} />
            <Sk w={i === 0 ? 38 : 54} h={24} r={4} />
            <Sk w={i === 1 ? 78 : 64} h={9} r={3} />
          </div>
        ))}
      </div>

      {/* Average macros, then split and goals. */}
      {[0, 1].map((i) => (
        <div
          className="m-sk-card m-sk-flush"
          style={{ marginBottom: 20 }}
          key={i}
        >
          <div className="m-sk-card-h2">
            <Sk w={i === 0 ? 150 : 158} h={12} r={3} />
          </div>
          <div className="m-sk-body">
            <div className="m-sk-macros">
              {[0, 1, 2, 3].map((j) => (
                <Sk key={j} w="100%" h={54} r={6} />
              ))}
            </div>
          </div>
        </div>
      ))}

      {/* Calorie trend and macro distribution. */}
      <div className="m-sk-split" style={{ marginBottom: 20 }}>
        {[0, 1].map((i) => (
          <div className="m-sk-card m-sk-flush" key={i}>
            <div className="m-sk-card-h2">
              <Sk w={170} h={12} r={3} />
            </div>
            <div className="m-sk-body">
              <Sk w="100%" h={280} r={6} />
            </div>
          </div>
        ))}
      </div>

      {/* The log ledger. */}
      <div className="m-sk-card m-sk-flush">
        <div className="m-sk-card-h2">
          <Sk w={138} h={12} r={3} />
        </div>
        <div className="m-sk-body">
          {[0, 1, 2, 3].map((i) => (
            <div className="m-sk-line" key={i}>
              <Sk w={i % 2 ? 152 : 178} h={10} r={3} />
              <Sk w="100%" h={8} r={99} />
              <Sk w={88} h={10} r={3} />
            </div>
          ))}
        </div>
      </div>
    </SkFrame>
  );
}

export default function AdminUserLoading() {
  return (
    <div className="admin-member">
      <AdminUserSkeleton />
    </div>
  );
}
