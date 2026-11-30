/// <reference types="mocha" />
import "mocha/mocha.js";
import { assert } from "chai";
import { getMochaConfig } from "@webwriter/build/test";
import { block, deep, drawn, mountMarkup, mountWidget, saved, select, unmount, until } from "./helpers";
import { DataSetUtils } from "../src/components/data-sets/data-set-utils";
import { DenseLayer } from "../src/components/network/dense-layer";

mocha.setup(getMochaConfig());

const ok = (condition: unknown, message: string) => assert.isTrue(!!condition, message);

for (const edit of [false, true]) {
  describe(`<webwriter-neural-network> data and language (${edit ? "edit" : "read"} mode)`, function () {
    this.timeout(30000);
    afterEach(unmount);

    it("the authored data block is read", async function () {
        const widget = await mountWidget({ edit });
      const authored = saved(widget);
      ok(widget.layerConfs.length === authored.layerConfs.length, "layerConfs differ from the block");
      ok(widget.layerConnectionConfs.length === authored.layerConnectionConfs.length, "layerConnectionConfs differ");
      ok(widget.dataSet.name === authored.dataSet.name || JSON.stringify(widget.dataSet) === JSON.stringify(authored.dataSet), "dataSet differs");
      ok(JSON.stringify(widget.settings) === JSON.stringify(authored.settings), "settings differ");
      ok(widget.hasAttribute("editable"), "the editable attribute is gone");
    });

    it("a change is written to the same block, once", async function () {
        const widget = await mountWidget({ edit });
      const before = saved(widget);
      const next = structuredClone(widget.settings);
      next.mayImport = false;
      widget.settings = next;
      await until(() => saved(widget).settings.mayImport === false, "the block to hold the change");
      const after = saved(widget);
      ok(widget.querySelectorAll(':scope > script[type="application/json"]').length === 1, "more than one data block");
      ok(block(widget).getAttribute("slot") === "data", "the block lost its slot");
      ok(JSON.stringify(after.layerConfs) === JSON.stringify(before.layerConfs), "an unrelated key changed");
      ok(JSON.stringify(after.availableDataSets) === JSON.stringify(before.availableDataSets), "datasets changed");
      ok(Object.keys(after).sort().join() === Object.keys(before).sort().join(), "the keys of the block changed");
    });

    it("in-place changes of an array are written when it is assigned again", async function () {
        const widget = await mountWidget({ edit });
      widget.qAndA.push({ title: "Q?", description: "A." });
      widget.qAndA = [...widget.qAndA];
      await until(() => saved(widget).qAndA?.some((entry: any) => entry.title === "Q?"), "first entry");
      widget.qAndA.push({ title: "Q2?", description: "A2." });
      widget.qAndA = [...widget.qAndA];
      await until(() => saved(widget).qAndA?.some((entry: any) => entry.title === "Q2?"), "second entry");
    });

    it("a remote change of the block updates the widget", async function () {
        const widget = await mountWidget({ edit });
      const data = saved(widget);
      data.layerConfs = data.layerConfs.slice(0, 1);
      data.layerConnectionConfs = [];
      block(widget).textContent = JSON.stringify(data);
      await until(() => widget.layerConfs.length === 1 && widget.layerConnectionConfs.length === 0, "the widget to follow the block");
    });

    it("a block without a key falls back to the default", async function () {
        const widget = await mountWidget({ edit });
      const data = saved(widget);
      delete data.settings;
      block(widget).textContent = JSON.stringify(data);
      await until(() => widget.settings.mayImport === true && Object.keys(widget.settings).length === 17, "default settings");
    });

    it("language follows the lang attribute, also in nested components", async function () {
        const widget = await mountWidget({ edit });
      let changes = 0;
      widget.addEventListener("optionschange", () => changes++);
      ok(widget.msg("Train") === "Train", "source language expected first");
      widget.setAttribute("lang", "de");
      await until(() => widget.msg("Train") === "Trainieren", "German in the widget");
      ok(changes > 0, "no optionschange for the drawer");
      widget.panel = "train";
      await until(() => deep(widget.shadowRoot, "training-train-card")?.shadowRoot?.textContent.includes("Trainieren"), "German in a nested card");
      widget.setAttribute("lang", "ja");
      await until(() => deep(widget.shadowRoot, "training-train-card")?.shadowRoot?.textContent.includes("電車"), "Japanese in a nested card");
      widget.removeAttribute("lang");
      await until(() => widget.msg("Train") === "Train", "back to the source language");
      await until(() => deep(widget.shadowRoot, "training-train-card")?.shadowRoot?.textContent.includes("Train for"), "source language in the nested card");
    });

    // the built-in data sets have no rows in the source or in the block: the widget loads them
    it("a data block that arrives while the rows load keeps its data set", async function () {
      const load = DataSetUtils.loadData;
      let release!: () => void;
      const loading = new Promise<void>((resolve) => (release = resolve));
      DataSetUtils.loadData = async (dataSet) => (await loading, load.call(DataSetUtils, dataSet));
      try {
        const widget = mountMarkup("<webwriter-neural-network></webwriter-neural-network>", { edit });
        const pima = DataSetUtils.defaultAvailableDataSets[1];
        widget.append(Object.assign(document.createElement("script"), { type: "application/json", slot: "data", textContent: JSON.stringify({ dataSet: pima }) }));
        await until(() => widget.dataSet.name === pima.name, "the data set of the block");
        release();
        await until(() => widget.dataSet.data.length > 0, "the rows");
        await new Promise((resolve) => setTimeout(resolve, 100));
        ok(widget.dataSet.name === pima.name && widget.dataSet.data.length === 768, `${widget.dataSet.name} with ${widget.dataSet.data.length} rows`);
        ok(saved(widget).dataSet.data.length === 0, "the rows were written to the block");
      } finally {
        DataSetUtils.loadData = load;
      }
    });

    it("a remote change keeps the rows of the active data set", async function () {
      const widget = mountMarkup("<webwriter-neural-network></webwriter-neural-network>", { edit });
      await until(() => widget.dataSet.data.length === 506, "the rows of the default data set");
      ok(!block(widget), "loading the rows wrote a block");
      widget.append(Object.assign(document.createElement("script"), { type: "application/json", slot: "data", textContent: JSON.stringify({ qAndA: [] }) }));
      await until(() => widget.qAndA.length === 0, "the remote change");
      await until(() => widget.dataSet.data.length === 506, "the rows after the remote change");
    });

    it("a selected built-in data set is saved without its rows", async function () {
      const widget = mountMarkup("<webwriter-neural-network></webwriter-neural-network>", { edit });
      await until(() => widget.dataSet.data.length === 506, "the rows of the default data set");
      const pima = widget.availableDataSets.find((entry: any) => entry.name === "Pima Indians Diabetes");
      widget.renderRoot.dispatchEvent(new CustomEvent("select-data-set", { detail: pima }));
      await until(() => widget.dataSet.data.length === 768, "the rows of the selected data set");
      await until(() => block(widget) && saved(widget).dataSet?.name === pima.name, "the block to hold the selection");
      ok(saved(widget).dataSet.data.length === 0, "the rows were written to the block");
    });

    it("the snippet's built-in data set gets its rows, and both built-ins stay selectable", async function () {
      const widget = await mountWidget({ edit });
      ok(saved(widget).dataSet.data.length === 0 && !("availableDataSets" in saved(widget)), "the snippet holds rows or data sets");
      await until(() => widget.dataSet.data.length === 768, "the rows of the snippet's data set");
      ok(widget.dataSet.name === "Pima Indians Diabetes", `data set ${widget.dataSet.name}`);
      ok(widget.availableDataSets.map((entry: any) => entry.name).join() === "Boston House Pricing,Pima Indians Diabetes", "the selectable data sets");
      await new Promise((resolve) => setTimeout(resolve, 100));
      ok(saved(widget).dataSet.data.length === 0, "the rows were written to the block");
    });

    it("a new layer saves its activation without the graphic, which the panel still shows", async function () {
      const widget = await mountWidget({ edit });
      const before = widget.layerConfs.length;
      DenseLayer.create({ pos: { x: 1000, y: 900 } });
      await until(() => saved(widget).layerConfs.length === before + 1, "the block to hold the new layer");
      const added = saved(widget).layerConfs.at(-1);
      ok(added.activation.name === "ReLu" && !("img" in added.activation), `saved activation: ${Object.keys(added.activation)}`);
      await until(() => drawn(widget).layers === before + 1, "the new layer to be drawn");
      select(widget, `layer-${added.layerId}`);
      await until(() => widget.selected.layer === `${added.layerId}`, "the selection");
      widget.panel = "layer";
      await until(() => deep(widget.shadowRoot, "layer-activation-card")?.shadowRoot?.querySelector("img")?.getAttribute("src")?.startsWith("data:image/svg+xml"), "the graphic in the panel");
    });

    it("the graphics that older versions saved with the layers are left out at the next change of the layers", async function () {
      const widget = await mountWidget({ edit });
      const data = saved(widget);
      for (const conf of data.layerConfs) conf.activation.img = "data:image/svg+xml;base64,PHN2Zy8+";
      block(widget).textContent = JSON.stringify(data);
      await until(() => widget.layerConfs.every((conf: any) => conf.activation.img), "the widget to read the old block");
      await new Promise((resolve) => setTimeout(resolve, 200));
      ok(saved(widget).layerConfs.every((conf: any) => conf.activation.img), "reading the old block rewrote it");
      DenseLayer.create({ pos: { x: 1000, y: 900 } });
      await until(() => saved(widget).layerConfs.length === data.layerConfs.length + 1, "the block to hold the new layer");
      ok(!JSON.stringify(saved(widget).layerConfs).includes('"img"'), "a graphic is still saved");
    });
  });
}

mocha.run();
