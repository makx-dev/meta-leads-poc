export interface hydrateLead {
    leadgen_id: string,
    created_at: string,
    name: string,
    email: string,
    phone?: string,
}

let leads: hydrateLead[] = []; // array to hold data

const leadIds = new Set<string>(); // to store IDs and check for duplicate in O(1)

export const isDuplicate = (leadgenId: string): boolean => {
    return leadIds.has(leadgenId);
};

export const addLead = (lead: hydrateLead) => {
    if (leadIds.has(lead.leadgen_id)) {
        console.log(`[LeadStore] Duplicate lead ID ignored: ${lead.leadgen_id}`);
        return false;
    }
    // Newest first
    leads.unshift(lead);
    leadIds.add(lead.leadgen_id);
    console.log(`[LeadStore] Lead added successfully. Total leads: ${leads.length}`);
    return true;
};

export const getLeads = (sinceId?: string): hydrateLead[] => {
    if (!sinceId) return leads; // return everything if no 'since' param
    const index = leads.findIndex(l => l.leadgen_id === sinceId);
    if (index === -1) return leads; // If ID not found, return everything
    // Return everything BEFORE the 'since' ID (since newest is first)
    return leads.slice(0, index);
};


