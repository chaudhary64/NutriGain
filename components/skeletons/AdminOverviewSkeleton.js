import { Sk, SkFrame } from "@/components/skeletons/Skeleton";
import "@/app/admin/overview.css";

export default function AdminOverviewSkeleton() {
  return (
    <SkFrame label="Loading the admin overview">
      <div className="ov ov-loading">
        <div className="ov-mast">
          <Sk w="min(90%, 410px)" h={52} r={10} />
          <Sk w="min(100%, 440px)" h={14} />
        </div>
        <div className="ov-stats">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="ov-card">
              <Sk w="65%" h={18} />
              <Sk w="40%" h={36} r={7} />
              <Sk w="85%" h={14} />
            </div>
          ))}
        </div>
        <div className="ov-grid">
          {[0, 1].map((panel) => (
            <div key={panel} className="ov-panel">
              <div className="ov-panel-h">
                <Sk w="52%" h={25} />
                <Sk w="20%" h={16} />
              </div>
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="ov-row">
                  {panel === 1 && <Sk w={40} h={40} r={99} />}
                  <div className="ov-row-main">
                    <Sk w={row % 2 ? "60%" : "45%"} h={15} />
                    <Sk w="75%" h={12} />
                  </div>
                  <Sk w={panel ? 18 : "20%"} h={14} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </SkFrame>
  );
}
