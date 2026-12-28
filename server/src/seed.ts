import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Ingredient from "./models/Ingredient";
import DrugFoodInteraction from "./models/DrugFoodInteraction";
import User from "./models/User";

dotenv.config();

const INGREDIENTS = [
  { canonicalName: "Wheat Flour", aliases: ["maida", "refined wheat flour", "atta", "whole wheat flour"], insCode: null, category: "Grain", novaLevel: 1, riskLevel: "low", allergenTags: ["gluten", "wheat"] },
  { canonicalName: "Rice Flour", aliases: ["chawal atta", "rice meal"], insCode: null, category: "Grain", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Corn Flour", aliases: ["maize flour", "corn starch", "cornstarch", "makki atta"], insCode: null, category: "Grain / Thickener", novaLevel: 2, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Gram Flour", aliases: ["besan", "chickpea flour"], insCode: null, category: "Legume Flour", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Oats", aliases: ["rolled oats", "oat flour", "instant oats"], insCode: null, category: "Grain", novaLevel: 1, riskLevel: "low", allergenTags: ["oats", "gluten"] },
  { canonicalName: "Barley", aliases: ["barley malt", "malt extract", "malted barley"], insCode: null, category: "Grain", novaLevel: 2, riskLevel: "low", allergenTags: ["gluten", "barley"] },
  { canonicalName: "Sugar", aliases: ["sucrose", "cane sugar", "added sugar", "invert sugar", "dextrose", "liquid glucose", "fructose"], insCode: null, category: "Sweetener", novaLevel: 3, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Brown Sugar", aliases: ["jaggery", "gur", "raw sugar", "demerara sugar"], insCode: null, category: "Sweetener", novaLevel: 2, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Honey", aliases: ["natural honey", "bee honey"], insCode: null, category: "Sweetener", novaLevel: 2, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "High Fructose Corn Syrup", aliases: ["hfcs", "corn syrup", "glucose fructose syrup"], insCode: null, category: "Sweetener", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Maltodextrin", aliases: ["malto dextrin", "corn maltodextrin"], insCode: null, category: "Thickener / Filler", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Aspartame", aliases: ["ins 951", "e951", "artificial sweetener"], insCode: "INS 951", category: "Sweetener", novaLevel: 4, riskLevel: "moderate", allergenTags: ["phenylalanine"] },
  { canonicalName: "Sucralose", aliases: ["ins 955", "e955"], insCode: "INS 955", category: "Sweetener", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Acesulfame Potassium", aliases: ["ace-k", "ins 950", "e950"], insCode: "INS 950", category: "Sweetener", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Stevia", aliases: ["steviol glycosides", "ins 960", "e960"], insCode: "INS 960", category: "Sweetener", novaLevel: 3, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Palm Oil", aliases: ["palmolein", "refined palm oil", "edible vegetable oil palm", "palm kernel oil"], insCode: null, category: "Fat / Oil", novaLevel: 3, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Sunflower Oil", aliases: ["refined sunflower oil", "edible sunflower oil"], insCode: null, category: "Fat / Oil", novaLevel: 2, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Soybean Oil", aliases: ["soya oil", "refined soybean oil"], insCode: null, category: "Fat / Oil", novaLevel: 2, riskLevel: "low", allergenTags: ["soy", "soya"] },
  { canonicalName: "Coconut Oil", aliases: ["copra oil", "virgin coconut oil"], insCode: null, category: "Fat / Oil", novaLevel: 2, riskLevel: "low", allergenTags: ["coconut"] },
  { canonicalName: "Hydrogenated Vegetable Oil", aliases: ["vanaspati", "trans fat", "partially hydrogenated oil"], insCode: null, category: "Fat / Oil", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Butter", aliases: ["milk fat", "clarified butter", "ghee", "butteroil"], insCode: null, category: "Dairy", novaLevel: 2, riskLevel: "low", allergenTags: ["milk", "dairy", "lactose"] },
  { canonicalName: "Milk Solids", aliases: ["milk powder", "skimmed milk powder", "whole milk powder", "whey powder", "dairy solids", "lactose"], insCode: null, category: "Dairy", novaLevel: 2, riskLevel: "low", allergenTags: ["milk", "dairy", "lactose"] },
  { canonicalName: "Cheese", aliases: ["cheddar", "aged cheese", "parmesan", "cheese powder", "mozzarella"], insCode: null, category: "Dairy", novaLevel: 3, riskLevel: "low", allergenTags: ["milk", "dairy", "lactose"] },
  { canonicalName: "Casein", aliases: ["sodium caseinate", "milk protein", "whey protein"], insCode: null, category: "Dairy Protein", novaLevel: 4, riskLevel: "low", allergenTags: ["milk", "dairy"] },
  { canonicalName: "Soy Lecithin", aliases: ["soya lecithin", "lecithin", "emulsifier 322", "ins 322", "e322"], insCode: "INS 322", category: "Emulsifier", novaLevel: 4, riskLevel: "low", allergenTags: ["soy", "soya"] },
  { canonicalName: "Soy Protein", aliases: ["soya protein", "soy flour", "tofu", "textured vegetable protein"], insCode: null, category: "Plant Protein", novaLevel: 4, riskLevel: "low", allergenTags: ["soy", "soya"] },
  { canonicalName: "Peanuts", aliases: ["peanut", "groundnut", "groundnuts", "arachis", "peanut butter"], insCode: null, category: "Nut / Legume", novaLevel: 1, riskLevel: "low", allergenTags: ["peanuts", "nuts"] },
  { canonicalName: "Almonds", aliases: ["almond", "badam"], insCode: null, category: "Tree Nut", novaLevel: 1, riskLevel: "low", allergenTags: ["tree nuts", "nuts", "almond"] },
  { canonicalName: "Cashews", aliases: ["cashew", "kaju"], insCode: null, category: "Tree Nut", novaLevel: 1, riskLevel: "low", allergenTags: ["tree nuts", "nuts", "cashew"] },
  { canonicalName: "Walnuts", aliases: ["walnut", "akhrot"], insCode: null, category: "Tree Nut", novaLevel: 1, riskLevel: "low", allergenTags: ["tree nuts", "nuts", "walnut"] },
  { canonicalName: "Egg", aliases: ["egg powder", "whole egg", "egg white", "egg yolk", "albumen"], insCode: null, category: "Animal Protein", novaLevel: 1, riskLevel: "low", allergenTags: ["egg", "eggs"] },
  { canonicalName: "Fish", aliases: ["fish sauce", "anchovy", "tuna", "fish oil"], insCode: null, category: "Seafood", novaLevel: 1, riskLevel: "low", allergenTags: ["fish", "seafood"] },
  { canonicalName: "Shellfish", aliases: ["shrimp", "prawn", "crab", "lobster", "crustacean"], insCode: null, category: "Seafood", novaLevel: 1, riskLevel: "low", allergenTags: ["shellfish", "seafood"] },
  { canonicalName: "Sesame", aliases: ["sesame seeds", "til", "tahini", "sesame oil"], insCode: null, category: "Seed", novaLevel: 1, riskLevel: "low", allergenTags: ["sesame"] },
  { canonicalName: "Mustard", aliases: ["mustard seeds", "mustard oil", "rai", "mustard powder"], insCode: null, category: "Seed / Spice", novaLevel: 1, riskLevel: "low", allergenTags: ["mustard"] },
  { canonicalName: "Salt", aliases: ["iodised salt", "iodized salt", "sodium chloride", "common salt", "sea salt", "rock salt"], insCode: null, category: "Seasoning", novaLevel: 2, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Potassium Chloride", aliases: ["ins 508", "e508", "salt substitute"], insCode: "INS 508", category: "Mineral Salt", novaLevel: 3, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Monosodium Glutamate", aliases: ["msg", "ajinomoto", "flavour enhancer 621", "ins 621", "e621"], insCode: "INS 621", category: "Flavour Enhancer", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Disodium Guanylate", aliases: ["ins 627", "e627"], insCode: "INS 627", category: "Flavour Enhancer", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Disodium Inosinate", aliases: ["ins 631", "e631"], insCode: "INS 631", category: "Flavour Enhancer", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Sodium Benzoate", aliases: ["preservative 211", "ins 211", "e211"], insCode: "INS 211", category: "Preservative", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Potassium Sorbate", aliases: ["ins 202", "e202", "preservative 202"], insCode: "INS 202", category: "Preservative", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Sodium Metabisulfite", aliases: ["ins 223", "e223", "sulphites", "sulfites"], insCode: "INS 223", category: "Preservative", novaLevel: 4, riskLevel: "high", allergenTags: ["sulfites"] },
  { canonicalName: "Sodium Nitrite", aliases: ["ins 250", "e250"], insCode: "INS 250", category: "Preservative", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Citric Acid", aliases: ["acidity regulator 330", "ins 330", "e330"], insCode: "INS 330", category: "Acidity Regulator", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Tartrazine", aliases: ["yellow 5", "colour 102", "ins 102", "e102"], insCode: "INS 102", category: "Colour", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Sunset Yellow FCF", aliases: ["yellow 6", "ins 110", "e110"], insCode: "INS 110", category: "Colour", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Allura Red AC", aliases: ["red 40", "ins 129", "e129"], insCode: "INS 129", category: "Colour", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Caramel Colour", aliases: ["ins 150d", "ins 150a", "e150d", "caramel color"], insCode: "INS 150d", category: "Colour", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "TBHQ", aliases: ["tertiary butylhydroquinone", "ins 319", "e319"], insCode: "INS 319", category: "Antioxidant", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "BHA", aliases: ["butylated hydroxyanisole", "ins 320", "e320"], insCode: "INS 320", category: "Antioxidant", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Sodium Bicarbonate", aliases: ["baking soda", "ins 500", "e500"], insCode: "INS 500", category: "Raising Agent", novaLevel: 2, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Guar Gum", aliases: ["ins 412", "e412"], insCode: "INS 412", category: "Thickener", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Xanthan Gum", aliases: ["ins 415", "e415"], insCode: "INS 415", category: "Thickener", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Carrageenan", aliases: ["ins 407", "e407"], insCode: "INS 407", category: "Thickener", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Calcium Carbonate", aliases: ["ins 170", "e170", "calcium"], insCode: "INS 170", category: "Mineral / Stabilizer", novaLevel: 3, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Turmeric", aliases: ["haldi", "curcumin", "ins 100", "e100"], insCode: "INS 100", category: "Spice / Colour", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Garlic Powder", aliases: ["garlic", "dehydrated garlic"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Onion Powder", aliases: ["onion", "dehydrated onion"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Chilli Powder", aliases: ["red chilli", "red chili", "paprika", "cayenne"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Cocoa Solids", aliases: ["cocoa powder", "cocoa mass", "cocoa butter", "chocolate"], insCode: null, category: "Flavouring", novaLevel: 3, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Caffeine", aliases: ["coffee extract", "guarana", "cola nut"], insCode: null, category: "Stimulant", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Alcohol", aliases: ["ethanol", "ethyl alcohol", "wine", "rum flavour"], insCode: null, category: "Solvent / Alcohol", novaLevel: 3, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Spinach", aliases: ["palak", "dried spinach", "leafy greens"], insCode: null, category: "Vegetable", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Grapefruit", aliases: ["grapefruit juice", "grapefruit extract"], insCode: null, category: "Fruit", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Yeast Extract", aliases: ["autolyzed yeast", "hydrolyzed yeast", "yeast"], insCode: null, category: "Flavour Enhancer", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Potassium Bromate", aliases: ["ins 924", "e924"], insCode: "INS 924", category: "Flour Treatment", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Potato", aliases: ["potato flakes", "dehydrated potato", "aloo"], insCode: null, category: "Vegetable", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Tomato", aliases: ["tomato paste", "tomato powder", "tomato puree"], insCode: null, category: "Vegetable", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Black Pepper", aliases: ["kali mirch", "pepper powder", "white pepper"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Cumin", aliases: ["jeera", "cumin powder", "cumin seeds"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Coriander", aliases: ["dhania", "coriander powder"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Ginger", aliases: ["adrak", "dry ginger", "ginger powder", "saunth"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Cardamom", aliases: ["elaichi", "cardamom powder"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Cinnamon", aliases: ["dalchini", "cinnamon powder"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Clove", aliases: ["laung", "clove powder"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Fenugreek", aliases: ["methi", "fenugreek seeds", "kasuri methi"], insCode: null, category: "Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Asafoetida", aliases: ["hing", "compounded asafoetida"], insCode: null, category: "Spice", novaLevel: 2, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Tamarind", aliases: ["imli", "tamarind paste", "tamarind extract"], insCode: null, category: "Fruit / Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Mango Powder", aliases: ["amchur", "dry mango powder"], insCode: null, category: "Fruit / Spice", novaLevel: 1, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Citrate", aliases: ["sodium citrate", "trisodium citrate", "ins 331", "e331"], insCode: "INS 331", category: "Acidity Regulator", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Malic Acid", aliases: ["ins 296", "e296"], insCode: "INS 296", category: "Acidity Regulator", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Lactic Acid", aliases: ["ins 270", "e270"], insCode: "INS 270", category: "Acidity Regulator", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Acetic Acid", aliases: ["vinegar", "ins 260", "e260"], insCode: "INS 260", category: "Acidity Regulator", novaLevel: 2, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Phosphoric Acid", aliases: ["ins 338", "e338"], insCode: "INS 338", category: "Acidity Regulator", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Carbonated Water", aliases: ["soda water", "sparkling water", "ins 290"], insCode: "INS 290", category: "Beverage Base", novaLevel: 2, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Ascorbic Acid", aliases: ["vitamin c", "ins 300", "e300"], insCode: "INS 300", category: "Antioxidant", novaLevel: 3, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Tocopherols", aliases: ["vitamin e", "ins 306", "ins 307", "mixed tocopherols"], insCode: "INS 306", category: "Antioxidant", novaLevel: 3, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Silicon Dioxide", aliases: ["anticaking agent 551", "ins 551", "e551"], insCode: "INS 551", category: "Anticaking Agent", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Calcium Chloride", aliases: ["ins 509", "e509"], insCode: "INS 509", category: "Firming Agent", novaLevel: 3, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Mono and Diglycerides", aliases: ["ins 471", "e471", "emulsifier 471"], insCode: "INS 471", category: "Emulsifier", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Polysorbate 80", aliases: ["ins 433", "e433"], insCode: "INS 433", category: "Emulsifier", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Sodium Carboxymethyl Cellulose", aliases: ["cmc", "ins 466", "e466", "cellulose gum"], insCode: "INS 466", category: "Thickener", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Pectin", aliases: ["ins 440", "e440"], insCode: "INS 440", category: "Gelling Agent", novaLevel: 3, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Gelatin", aliases: ["gelatine", "bovine gelatin", "porcine gelatin"], insCode: null, category: "Gelling Agent", novaLevel: 3, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Sodium Stearoyl Lactylate", aliases: ["ssl", "ins 481", "e481"], insCode: "INS 481", category: "Emulsifier", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Brilliant Blue FCF", aliases: ["blue 1", "ins 133", "e133"], insCode: "INS 133", category: "Colour", novaLevel: 4, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Carmoisine", aliases: ["azorubine", "ins 122", "e122"], insCode: "INS 122", category: "Colour", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Ponceau 4R", aliases: ["ins 124", "e124"], insCode: "INS 124", category: "Colour", novaLevel: 4, riskLevel: "high", allergenTags: [] },
  { canonicalName: "Vanilla Extract", aliases: ["vanillin", "vanilla flavour", "ethyl vanillin"], insCode: null, category: "Flavouring", novaLevel: 4, riskLevel: "low", allergenTags: [] },
  { canonicalName: "Licorice", aliases: ["liquorice", "mulethi", "glycyrrhizin"], insCode: null, category: "Herb / Flavouring", novaLevel: 1, riskLevel: "moderate", allergenTags: [] },
  { canonicalName: "Banana", aliases: ["banana powder", "dehydrated banana"], insCode: null, category: "Fruit", novaLevel: 1, riskLevel: "low", allergenTags: [] },
];

const INTERACTIONS = [
  {
    drugName: "metformin",
    ingredientOrTag: "sugar",
    severity: "moderate",
    warning: "High added sugar can worsen blood-glucose control while taking Metformin.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "metformin",
    ingredientOrTag: "high fructose corn syrup",
    severity: "moderate",
    warning: "High fructose corn syrup may spike blood glucose and counteract Metformin therapy.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "metformin",
    ingredientOrTag: "alcohol",
    severity: "high",
    warning: "Alcohol combined with Metformin increases the risk of lactic acidosis.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "warfarin",
    ingredientOrTag: "spinach",
    severity: "high",
    warning: "High vitamin K in spinach/leafy greens can reduce Warfarin's blood-thinning effect.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "warfarin",
    ingredientOrTag: "soy",
    severity: "moderate",
    warning: "Soy products may alter INR levels and interfere with Warfarin dosing stability.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "atorvastatin",
    ingredientOrTag: "grapefruit",
    severity: "high",
    warning: "Grapefruit inhibits CYP3A4 metabolism and can raise Atorvastatin levels in blood.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "amlodipine",
    ingredientOrTag: "grapefruit",
    severity: "moderate",
    warning: "Grapefruit may increase Amlodipine levels and cause excessive blood-pressure drop.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "lisinopril",
    ingredientOrTag: "potassium chloride",
    severity: "high",
    warning: "Potassium salt substitutes with Lisinopril can raise risk of hyperkalemia.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "levothyroxine",
    ingredientOrTag: "soy",
    severity: "moderate",
    warning: "Soy products may decrease absorption of Levothyroxine if taken close together.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "levothyroxine",
    ingredientOrTag: "calcium",
    severity: "moderate",
    warning: "Calcium-fortified ingredients can bind Levothyroxine and reduce its absorption.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "ciprofloxacin",
    ingredientOrTag: "dairy",
    severity: "high",
    warning: "Dairy/calcium products bind Ciprofloxacin and can significantly reduce antibiotic effectiveness.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "ciprofloxacin",
    ingredientOrTag: "caffeine",
    severity: "moderate",
    warning: "Ciprofloxacin slows caffeine clearance, increasing jitteriness, heart rate, or insomnia.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "aspirin",
    ingredientOrTag: "alcohol",
    severity: "high",
    warning: "Alcohol combined with Aspirin increases the risk of stomach irritation and bleeding.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "losartan",
    ingredientOrTag: "potassium chloride",
    severity: "high",
    warning: "Potassium salt substitutes with Losartan can raise blood potassium levels (hyperkalemia).",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "simvastatin",
    ingredientOrTag: "grapefruit",
    severity: "high",
    warning: "Grapefruit inhibits CYP3A4 and can significantly increase Simvastatin toxicity risk.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "furosemide",
    ingredientOrTag: "licorice",
    severity: "moderate",
    warning: "Licorice (glycyrrhizin) may worsen potassium loss when combined with Furosemide.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "tetracycline",
    ingredientOrTag: "dairy",
    severity: "high",
    warning: "Dairy products bind Tetracycline and markedly decrease antibiotic absorption.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "doxycycline",
    ingredientOrTag: "calcium",
    severity: "moderate",
    warning: "High-calcium foods may reduce Doxycycline absorption if taken together.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "ibuprofen",
    ingredientOrTag: "alcohol",
    severity: "high",
    warning: "Alcohol combined with Ibuprofen increases the risk of gastrointestinal bleeding.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "spironolactone",
    ingredientOrTag: "banana",
    severity: "moderate",
    warning: "Excess high-potassium foods like banana with Spironolactone may raise potassium levels.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
  {
    drugName: "phenelzine",
    ingredientOrTag: "cheese",
    severity: "high",
    warning: "Aged cheese contains tyramine which can trigger severe blood-pressure spikes with MAOIs.",
    sourceReference: "OpenFDA Drug Labeling Reference",
  },
];

async function runSeed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI missing in .env");
  }
  await mongoose.connect(uri);
  console.log("Connected to MongoDB for seeding...");

  for (const ing of INGREDIENTS) {
    await Ingredient.updateOne(
      { canonicalName: ing.canonicalName },
      { $set: ing },
      { upsert: true }
    );
  }
  console.log(`Seeded ${INGREDIENTS.length} ingredients.`);

  for (const rule of INTERACTIONS) {
    await DrugFoodInteraction.updateOne(
      { drugName: rule.drugName, ingredientOrTag: rule.ingredientOrTag },
      { $set: rule },
      { upsert: true }
    );
  }
  console.log(`Seeded ${INTERACTIONS.length} drug-food interaction rules.`);

  const adminEmail = "admin@nutridecode.local";
  const exists = await User.findOne({ email: adminEmail });
  if (!exists) {
    await User.create({
      name: "NutriDecode Admin",
      email: adminEmail,
      passwordHash: await bcrypt.hash("admin123", 10),
      role: "admin",
      healthProfile: { allergens: [], conditions: [] },
      activeMedications: [],
    });
    console.log("Created default admin account: admin@nutridecode.local / admin123");
  }

  await mongoose.disconnect();
  console.log("Seeding complete.");
}

runSeed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
