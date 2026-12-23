import type { Metadata } from "next";
import { requireStaffResourceAdmin } from "@/lib/staffAdminMode.server";
import { RewardCampaignDraft } from "@/components/rewards/RewardCampaignDraft";
export const metadata:Metadata={title:"Rewards Programme | ElevateU Admin",robots:{index:false,follow:false}};
export default async function StaffRewardsPage(){const {userId}=await requireStaffResourceAdmin(true);return <RewardCampaignDraft owner={userId} month={new Date().toISOString().slice(0,7)}/>;}
