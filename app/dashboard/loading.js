import { Sk, SkFrame } from "@/components/Skeleton";
import "./today.css";

// Account also falls back to this boundary. Keep the placeholders unlabeled.
export default function DashboardSkeleton() {
  return (
    <SkFrame label="Loading your dashboard">
      <div className="td-shell">
        <div className="td-mast">
          <div className="td-placeholder">
            <Sk w={140} />
            <Sk w={136} h={54} />
            <Sk w={216} />
          </div>
          <div className="td-acts">
            <Sk w={150} h={50} r={99} />
          </div>
        </div>
        <div className="td-panel">
          <div className="td-head">
            <Sk w={124} h={24} />
            <Sk w={138} />
          </div>
          <div className="td-budget">
            <div className="td-energy">
              <div className="td-ring">
                <Sk h="100%" r={99} />
              </div>
              <span className="m-sk-text" aria-hidden="true">
                <Sk h={11} />
                <Sk h={11} />
                <Sk w="64%" h={11} />
              </span>
            </div>
            {[0, 1, 2].map((i) => (
              <div className="td-placeholder" key={i}>
                <Sk w="60%" />
                <Sk h={24} />
                <Sk h={8} r={99} />
              </div>
            ))}
          </div>
        </div>
        <div className="td-details">
          <div className="td-panel">
            <div className="td-head">
              <Sk w={90} h={24} />
            </div>
            {[0, 1, 2, 3].map((i) => (
              <div className="td-sk-row" key={i}>
                <Sk w="50%" />
                <Sk w={60} h={40} r={99} />
              </div>
            ))}
          </div>
          <div className="td-panel td-training">
            <div className="td-head">
              <Sk w={110} h={24} />
            </div>
            <div className="td-train">
              <Sk w={100} h={100} r={50} />
              <Sk w="50%" />
            </div>
          </div>
        </div>
      </div>
    </SkFrame>
  );
}
