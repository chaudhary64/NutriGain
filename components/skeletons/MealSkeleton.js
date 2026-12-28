import { Sk, SkFrame } from "@/components/skeletons/Skeleton";
import "@/app/dashboard/meal/meal.css";

export default function MealSkeleton() {
  return (
    <SkFrame label="Loading your meal log">
      <div className="ml-placeholder">
        <div className="ml-head">
          <div className="m-sk-head-l">
            <Sk w={132} h={14} />
            <Sk w={148} h={55} />
            <Sk w={188} h={15} />
          </div>
          <Sk w="min(100%, 266px)" h={50} r={99} />
        </div>
        <div className="ml-targets">
          <div className="ml-targets-h">
            <Sk w="42%" h={24} />
            <Sk w="38%" h={38} r={99} />
          </div>
          <div className="ml-cols">
            {[0, 1, 2, 3].map((i) => (
              <div className="ml-col" key={i}>
                <Sk w="52%" h={14} />
                <Sk w="70%" h={30} />
                <Sk w="100%" h={7} />
                <Sk w="76%" h={13} />
              </div>
            ))}
          </div>
        </div>
        <div className="ml-log">
          <div className="ml-log-h">
            <Sk w={96} h={30} />
          </div>
          <div className="ml-form">
            <div className="ml-search">
              <Sk w="100%" h={48} r={13} />
            </div>
            <Sk w="100%" h={48} r={13} />
            <Sk w="100%" h={48} r={13} />
            <div className="ml-addwrap">
              <Sk w="100%" h={50} r={99} />
            </div>
          </div>
        </div>
        <div className="ml-ledger">
          <div className="ml-ledger-h">
            <Sk w={96} h={32} />
          </div>
          {[0, 1, 2, 3].map((i) => (
            <div className="ml-slot ml-slot-head" key={i}>
              <Sk w="var(--art)" h="var(--art)" r={99} />
              <Sk w={86} h={16} />
              <Sk w={40} h={40} r={99} />
            </div>
          ))}
        </div>
      </div>
    </SkFrame>
  );
}
