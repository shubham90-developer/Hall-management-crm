import mongoose from "mongoose";
import config from "../config";
import User from "../modules/auth/auth.model";
import { Gst } from "../modules/gst/gst.model";
import { CateringCompany } from "../modules/cateringNames/cateringModel";

const escapeRegex = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const nameArg = args.find((a) => !a.startsWith("--"));

  await mongoose.connect(config.database_url as string);

  const user = await User.findOne();
  if (!user) throw new Error("No user found");

  const name = (nameArg || user.cateringCompanyName || "").trim();
  if (!name)
    throw new Error("No company name given and none saved in Settings");

  const company = await CateringCompany.findOne({
    cateringCompanyName: new RegExp(`^${escapeRegex(name)}$`, "i"),
  });
  if (!company) throw new Error(`Catering company "${name}" not found`);

  const gst = await Gst.findOne();
  const inv = user.invoiceNoSettings;

  const set: Record<string, any> = {};
  if (!company.phone && user.cateringPhone) set.phone = user.cateringPhone;
  if (!company.email && user.cateringEmail) set.email = user.cateringEmail;
  if (!company.gstNo && user.cateringGst) set.gstNo = user.cateringGst;
  if (!company.hsnNo && user.cateringHsn) set.hsnNo = user.cateringHsn;
  if (!company.address && user.cateringAddress)
    set.address = user.cateringAddress;
  if (company.gstPercent == null && gst) {
    set.gstPercent = gst.gst;
    set.gstType = gst.gstType || "Regular";
  }
  if (!company.invoiceNoSettings && inv) {
    set.invoiceNoSettings = {
      prefix: inv.prefix,
      separator: inv.separator,
      includeMonth: inv.includeMonth,
      suffix: inv.suffix,
      lastSeq: inv.lastSeq,
    };
  }

  console.log(`Company: ${company.cateringCompanyName}`);
  console.log(apply ? "Applying:" : "DRY RUN (add --apply to write):", set);

  if (apply && Object.keys(set).length) {
    await CateringCompany.updateOne({ _id: company._id }, { $set: set });
    console.log("Done.");
  } else if (apply) {
    console.log("Nothing to change.");
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
