async function getCurrentSubjects(){
 const user=CampusAPI.getCurrentUser()||{};
 const response=await CampusAPI.getSubjects({semester:Number(user.semester)||4});
 return response.data.subjects.map(subject=>({id:subject._id,data:subject}));
}
function escapeHTML(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
