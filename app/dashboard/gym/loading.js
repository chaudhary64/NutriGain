import { Sk, SkFrame } from "@/components/Skeleton";
import "./gym.css";

export default function GymSkeleton() {
  return (
    <SkFrame label="Loading your training session">
      <div className="gy-placeholder">
        <div className="gy-head">
          <div className="gy-head-main m-sk-head-l">
            <Sk w={128} h={14} />
            <Sk w="min(90%, 290px)" h={54} />
            <Sk w={204} h={15} />
          </div>
          <div className="gy-tools-row">
            <Sk w={118} h={50} r={99} />
            <Sk w={150} h={50} r={99} />
          </div>
        </div>
        <div className="gy-session">
          <div className="gy-overview">
            <div className="gy-session-h">
              <div className="gy-session-meta m-sk-head-l">
                <Sk w={105} h={28} />
                <Sk w={140} h={40} r={99} />
              </div>
            </div>
            <div className="gy-stats">
              {[1, 2, 3].map((n) => (
                <div key={n}>
                  <Sk w="80%" h={60} />
                </div>
              ))}
            </div>
          </div>
          <div className="gy-rest">
            <Sk w="min(100%, 300px)" h={26} />
            <Sk w="min(80%, 414px)" h={14} />
          </div>
        </div>
      </div>
    </SkFrame>
  );
}
