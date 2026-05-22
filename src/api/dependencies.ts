import type { JobQueryService } from "../shared/services/job-query.service.js";
import type { TakedownQueueService } from "../shared/services/takedown-queue.service.js";

export type AppDependencies = {
  takedownQueue: TakedownQueueService;
  jobQuery: JobQueryService;
};
