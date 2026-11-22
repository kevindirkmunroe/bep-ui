import {api} from "../../utils/api";

interface BrowserTask {
    eventRunTaskId: string;
    eventRunId: string;
    eventId: string;
    platform: string;
    action: "FILL_FORM";
    status: "pending" | "running" | "completed" | "failed";
    created_at: Date;
    updated_at: Date;
}

class EventTaskManager {

    async createEventTask(eventRunId: string, eventId: string, platform: string)  {
        try{
          await api.post("/workflow/task", {eventRunId, eventId, platform})
        }catch(err){
            return null;
        }
    }

    async updateEventTask(task: BrowserTask){
        try{
            await api.patch("/workflow/task", {task});
        }catch(err){
            return null;
        }
    }

    async getNextPendingTask(){
        try{
           await api.get("/workflow/task");
        }catch(err){
            return {};
        }
    }
}
