import { Sk, SkRegion } from "@/components/Skeleton";
import "./stats.css";

function Bands() {
  return (
    <>
      <Sk w="65%" h={16} className="st-meta" />
      <div className="st-overview">
        <div className="st-lead">
          {[0, 1, 2].map((i) => (
            <div className="st-cell st-loading" key={i}>
              <Sk w={110} h={14} className="st-lbl2" />
              <Sk w={92} h={32} />
              <Sk w="75%" h={14} className="st-note" />
              <Sk h={14} />
            </div>
          ))}
        </div>
        <div className="st-streak">
          <Sk w="100%" h={20} />
        </div>
      </div>
      <div className="st-bands">
        <div className="m-card">
          <div className="m-card-h">
            <Sk w={156} h={28} />
            <Sk w={150} h={40} r={99} />
          </div>
          <div className="st-wt">
            <div className="st-wt-main">
              <div className="st-chart">
                <Sk h="100%" r={14} />
              </div>
              <Sk w="55%" />
            </div>
            <div className="st-wt-side">
              <Sk w={110} />
              <Sk h={44} r={13} />
              <Sk w={70} />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Sk key={i} h={18} />
              ))}
            </div>
          </div>
        </div>
        {[4, 3, 3].map((count, i) => (
          <div key={i} className="m-card">
            <div className="m-card-h">
              <Sk w={138} h={28} />
            </div>
            <div className="st-body st-loading">
              <div className={i === 0 ? "st-macros" : "st-figs"}>
                {Array.from({ length: count }, (_, j) => (
                  <Sk key={j} w="80%" h={54} />
                ))}
              </div>
              <Sk h={110} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

export default function StatsPageSkeleton() {
  return (
    <div className="st ng-container">
      <SkRegion label="Loading your progress">
        <div className="st-mast">
          <div className="st-loading">
            <Sk w={106} />
            <Sk w={196} h={50} />
          </div>
          <Sk w={255} h={48} r={99} />
        </div>
        <Bands />
      </SkRegion>
    </div>
  );
}

export function StatsBandsSkeleton() {
  return (
    <SkRegion label="Loading your stats">
      <Bands />
    </SkRegion>
  );
}
