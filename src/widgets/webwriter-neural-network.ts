import { localizer } from '@webwriter/lit/localize'
import { jsonData } from '@webwriter/lit/data'
import { sourceLocale, targetLocales } from "../../localization/generated/locale-codes.js";
import '../model/tf-quiet-load'

import { LitElementWw, computed, signal } from '@webwriter/lit'
import { CSSResult, TemplateResult, html, PropertyDeclarations } from 'lit'
import { customElement } from 'lit/decorators.js'
import { ContextRoot } from '@lit/context'

import shoelaceLightStyles from '@shoelace-style/shoelace/dist/themes/light.styles.js'

import { globalStyles } from '../components/global-styles'
import { neuralNetworkStyles } from '../components/neural-network.styles'

import { ConfigurationController } from '../components/configuration-controller'

import type { SetupStatus, Settings, QAndAEntry, Selected, SelectedEle } from '../model/app-types'
import { setupStatusContext, editableContext, settingsContext, qAndAContext, canvasContext, networkContext, layerConfsContext, layerConnectionConfsContext, dataSetContext, availableDataSetsContext, trainOptionsContext, modelConfContext, selectedContext, selectedEleContext, panelContext } from '../components/contexts'
import { SetupController } from '../components/setup-controller'
import { SetupUtils } from '../model/setup-utils'

import { SettingsController } from '../components/settings-controller'
import { SettingsUtils } from '../model/settings-utils'

import { QAndAController } from '../components/q-and-a-controller'
import { QAndAUtils } from '../components/q-and-a-utils'

import type { CCanvas } from '../components/canvas'

import type { CLayerConf, CLayerConnectionConf, TrainOptions, ModelConf } from '../model/network-types'
import { CNetwork } from '../components/network/network'
import { NetworkController } from '../components/network/network-controller'

import type { DataSet } from '../model/data-types'
import { historyTable } from '../model/csv-data'
import type { Table } from '../model/csv-data'
import { DataSetController } from '../components/data-set-controller'
import { DataSetUtils } from '../components/data-sets/data-set-utils'

import { ModelController } from '../components/model-controller'
import { ModelUtils } from '../model/model-utils'

import { SelectionController } from '../components/selection-controller'

import { PanelController } from '../components/panel-controller'

import { CCanvasArea } from '../components/canvas-area'
import { MenuArea } from '../components/menu-area'
import { ContextProvider } from '@lit/context'

// the width below which the menu is below the canvas (see the styles)
const STACK_WIDTH = 640

type ConfigurationData = {
  settings: Settings
  qAndA: QAndAEntry[]
  layerConfs: CLayerConf[]
  layerConnectionConfs: CLayerConnectionConf[]
  dataSet: DataSet
  availableDataSets: DataSet[]
  trainOptions: TrainOptions
}

/**
 * Feed-forward neural network that learners build, train in the browser on a numeric data set and
 * predict with, for regression or classification. Use it to show how layers, neurons, activation
 * functions and hyperparameters change what a network learns.
 *
 * All its content is the data block: the layers and their connections, the active and the selectable
 * data sets, the training options, what learners may change, and the Help entries. Omitted keys take
 * their defaults: without a block it shows the Boston House Pricing data set and an empty network that
 * learners build from the Start panel. A trained model is not saved.
 *
 * @summary Feed-forward neural network to build, train on a data set and predict with, configured by a JSON data block.
 *
 * @tag webwriter-neural-network
 * @tagname webwriter-neural-network
 *
 * @data {schemas/configuration.schema.json} - The network, its data sets, the training options, what learners may change and the Help entries.
 *
 * @fires focus - Plain `Event` dispatched on the widget when the network canvas is clicked.
 *
 * @part canvas - The drawing area with the network.
 * @part menu - The side menu with the panels.
 *
 * @cssproperty --ww-text-color - Text color of the widget and the network labels.
 * @cssproperty --ww-font-family - Font family of the widget.
 * @cssproperty --ww-theme-accent-1 - Color of the layers, neurons and edges of the network.
 * @cssproperty --ww-theme-accent-2 - Color of the selected layer, neuron or edge.
 * @cssproperty --sl-color-neutral-0 - Host background color (forwarded from Shoelace).
 * @cssproperty --sl-color-neutral-50 - Divider color (forwarded from Shoelace).
 */
@customElement("webwriter-neural-network")
export class WebwriterNeuralNetwork extends LitElementWw {
  /** Styles for the host layout, canvas/menu areas and divider. */
  static styles: CSSResult[] = [
    shoelaceLightStyles,
    globalStyles,
    neuralNetworkStyles,
  ]

  /** Scoped element registry for child components used by this widget. */
  static scopedElements = {
    "canvas-area": CCanvasArea,
    "menu-area": MenuArea,
    "c-network": CNetwork
  }

  get options() {
    return {
      editable: { type: "checkbox" as const, label: this.msg("Allow editing") },
      importCsv: { type: "file" as const, accept: ".csv", label: { _: "Import CSV", de: "CSV importieren" } },
      importJson: { type: "file" as const, accept: ".json", label: { _: "Import JSON", de: "JSON importieren" } },
      exportCsv: { type: "button" as const, label: { _: "Export CSV", de: "CSV exportieren" } },
      exportJson: { type: "button" as const, label: { _: "Export JSON", de: "JSON exportieren" } },
    }
  }

  /** Declares reactive properties and attribute reflection. */
  static properties: PropertyDeclarations = {
    setupStatus: { attribute: false },
    editable: { attribute: true, type: Boolean, reflect: true },
    settings: { attribute: false },
    qAndA: { attribute: false },
    canvas: {attribute: false},
    network: {attribute: false},
    layerConfs: { attribute: false },
    layerConnectionConfs: { attribute: false },
    dataSet: { attribute: false },
    availableDataSets: { attribute: false },
    trainOptions: { attribute: false },
    modelConf: { attribute: false },
    selected: { attribute: false },
    selectedEle: { attribute: false },
    panel: { attribute: false }
  }

  protected localize = localizer(this, {
    sourceLocale,
    targetLocales,
    load: (locale) => import(`../../localization/generated/${locale}.ts`),
    drawer: true,
  })
  public readonly msg = this.localize.msg

  // The configuration lives in the widget's JSON data block, one key per entry.
  private restoringConfiguration = false
  #data = jsonData<ConfigurationData>(this, {
    defaults: {
      settings: structuredClone(SettingsUtils.defaultSettings),
      qAndA: [...QAndAUtils.defaultQAndA],
      layerConfs: [],
      layerConnectionConfs: [],
      dataSet: DataSetUtils.defaultDataSet,
      availableDataSets: DataSetUtils.defaultAvailableDataSets,
      trainOptions: structuredClone(ModelUtils.defaultTrainOptions),
    },
    changed: (saved) => this.restoreConfiguration(saved),
  })

  #history = signal<Table>(historyTable([]))
  #historySource: unknown

  readonly signals = {
    /**
     * The training history: column `epoch`, then the metrics that training logs (`loss` and `val_loss`,
     * for classification also `acc` and `val_acc`), one row per finished epoch. Empty before training and
     * after a reload, since a trained model is not saved.
     */
    history: { signal: computed(() => this.#history.get()), shape: 'table', label: { _: 'Training history' } },
    /** The training loss of the last finished epoch, or null before training. */
    loss: { signal: computed(() => {
      const { columns, rows } = this.#history.get()
      const at = columns.indexOf('loss')
      return rows.length && at > 0 ? (rows[rows.length - 1][at] as number | null) : null
    }), shape: 'number', label: { _: 'Loss' } },
  }

  // CONTROLLERS - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  /** @internal Global configuration controller for the widget. */
  private configurationController = new ConfigurationController(this)

  /** @internal Controller handling setup lifecycle and transitions. */
  private setupController = new SetupController(this)

  /** @internal Controller for reading/updating settings. */
  private settingsController = new SettingsController(this)

  /** @internal Controller for maintaining Q&A content. */
  private qAndAController = new QAndAController(this)

  /** @internal Controller handling network operations and mutations. */
  networkController = new NetworkController(this)

  /** @internal Controller for dataset loading/validation and selection. */
  private dataSetController = new DataSetController(this)

  /** @internal Controller for model lifecycle and training orchestration. */
  modelController = new ModelController(this)

  /** @internal Controller handling selection logic and events. */
  selectionController = new SelectionController(this)

  /** @internal Controller for panel state and interactions. */
  private panelController = new PanelController(this)

  // PROPERTIES - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  /** Runtime state: whether the canvas is ready and the widget is still loading. Not saved. */
  get setupStatus(): SetupStatus {
    return this.setupStatusProvider.value
  }
  set setupStatus(value: SetupStatus) {
    this.setupStatusProvider.setValue(value)
    this.requestUpdate("setupStatus")
  }
  /**
   * Author mode for everyone who sees the widget, readers included: shows the Settings tab and Q&A
   * editing, and ignores `settings`. The snippets set it so that authors can configure the widget after
   * inserting it; leave it out where `settings` should restrict learners.
   */
  get editable(): boolean {
    return this.editableProvider.value
  }
  set editable(value: boolean) {
    this.editableProvider.setValue(value)
    this.requestUpdate("editable")
  }

  /** The `settings` key of the data block: what learners may see and change. Assign a new object to change it. */
  get settings(): Settings {
    return this.settingsProvider.value
  }
  set settings(value: Settings) {
    this.settingsProvider.setValue(value)
    this.persistConfiguration("settings", value)
    this.requestUpdate("settings")
  }
  /** The `qAndA` key of the data block: the entries of the Help panel. */
  get qAndA(): QAndAEntry[] {
    return this.qAndAProvider.value
  }
  set qAndA(value: QAndAEntry[]) {
    this.qAndAProvider.setValue(value)
    this.persistConfiguration("qAndA", value)
    this.requestUpdate("qAndA")
  }
  /** Runtime state: the canvas that draws the network, once it is created. Not saved. */
  get canvas(): CCanvas | undefined {
    return this.canvasProvider.value
  }
  set canvas(value: CCanvas | undefined) {
    this.canvasProvider.setValue(value)
    this.requestUpdate("canvas")
  }

  /** Runtime state: the internal network element that holds the layers and built tensors. Not saved. */
  get network(): CNetwork | undefined {
    return this.networkProvider.value
  }
  set network(value: CNetwork | undefined) {
    this.networkProvider.setValue(value)
    this.requestUpdate("network")
  }

  /** The `layerConfs` key of the data block: the layers. */
  get layerConfs(): CLayerConf[] {
    return this.layerConfsProvider.value
  }
  set layerConfs(value: CLayerConf[]) {
    this.layerConfsProvider.setValue(value)
    this.persistConfiguration("layerConfs", value)
    this.requestUpdate("layerConfs")
  }

  /** The `layerConnectionConfs` key of the data block: which layer feeds which. */
  get layerConnectionConfs(): CLayerConnectionConf[] {
    return this.layerConnectionConfsProvider.value
  }
  set layerConnectionConfs(value: CLayerConnectionConf[]) {
    this.layerConnectionConfsProvider.setValue(value)
    this.persistConfiguration("layerConnectionConfs", value)
    this.requestUpdate("layerConnectionConfs")
  }

  /** The `dataSet` key of the data block: the active data set. */
  get dataSet(): DataSet {
    return this.dataSetProvider.value
  }
  set dataSet(value: DataSet) {
    this.dataSetProvider.setValue(value)
    this.persistConfiguration("dataSet", value)
    this.requestUpdate("dataSet")
  }

  /** The `availableDataSets` key of the data block: the data sets learners can choose from. */
  get availableDataSets(): DataSet[] {
    return this.availableDataSetsProvider.value
  }
  set availableDataSets(value: DataSet[]) {
    this.availableDataSetsProvider.setValue(value)
    this.persistConfiguration("availableDataSets", value)
    this.requestUpdate("availableDataSets")
  }

  /** The `trainOptions` key of the data block: the hyperparameters. */
  get trainOptions(): TrainOptions {
    return this.trainOptionsProvider.value
  }
  set trainOptions(value: TrainOptions) {
    this.trainOptionsProvider.setValue(value)
    this.persistConfiguration("trainOptions", value)
    this.requestUpdate("trainOptions")
  }

  /** Runtime state: the built TensorFlow.js model, its training progress and history. Not saved; a reload starts untrained. */
  get modelConf(): ModelConf {
    return this.modelConfProvider.value
  }
  set modelConf(value: ModelConf) {
    this.modelConfProvider.setValue(value)
    // the model changes on every batch, the history only after an epoch
    // (the epochs are pushed into the same array, a restored model brings a new one)
    if (value.history !== this.#historySource || value.history.length !== this.#history.get().rows.length) {
      this.#historySource = value.history
      this.#history.set(historyTable(value.history))
    }
    this.requestUpdate("modelConf")
  }

  /** Runtime state: the id of the selected layer, neuron or edge. Not saved. */
  get selected(): Selected {
    return this.selectedProvider.value
  }
  set selected(value: Selected) {
    this.selectedProvider.setValue(value)
    this.requestUpdate("selected")
  }

  /** Runtime state: the selected layer, neuron or edge element. Not saved. */
  get selectedEle(): SelectedEle | undefined {
    return this.selectedEleProvider.value
  }
  set selectedEle(value: SelectedEle | undefined) {
    this.selectedEleProvider.setValue(value)
    this.requestUpdate("selectedEle")
  }

  /** Runtime state: the name of the open side panel, such as `network` or `train`, or undefined. Not saved. */
  get panel(): string | undefined {
    return this.panelProvider.value
  }
  set panel(value: string | undefined) {
    this.panelProvider.setValue(value)
    this.requestUpdate("panel")
  }

  // INTERNAL STATE - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  /** @internal Container reference for displaying training metrics. */
  trainMetricsContainer: HTMLDivElement

  protected setupStatusProvider: ContextProvider<typeof setupStatusContext, WebwriterNeuralNetwork>
  protected editableProvider: ContextProvider<typeof editableContext, WebwriterNeuralNetwork>
  protected settingsProvider: ContextProvider<typeof settingsContext, WebwriterNeuralNetwork>
  protected qAndAProvider: ContextProvider<typeof qAndAContext, WebwriterNeuralNetwork>
  protected canvasProvider: ContextProvider<typeof canvasContext, WebwriterNeuralNetwork>
  protected networkProvider: ContextProvider<typeof networkContext, WebwriterNeuralNetwork>
  protected layerConfsProvider: ContextProvider<typeof layerConfsContext, WebwriterNeuralNetwork>
  protected layerConnectionConfsProvider: ContextProvider<typeof layerConnectionConfsContext, WebwriterNeuralNetwork>
  protected dataSetProvider: ContextProvider<typeof dataSetContext, WebwriterNeuralNetwork>
  protected availableDataSetsProvider: ContextProvider<typeof availableDataSetsContext, WebwriterNeuralNetwork>
  protected trainOptionsProvider: ContextProvider<typeof trainOptionsContext, WebwriterNeuralNetwork>
  protected modelConfProvider: ContextProvider<typeof modelConfContext, WebwriterNeuralNetwork>
  protected selectedProvider: ContextProvider<typeof selectedContext, WebwriterNeuralNetwork>
  protected selectedEleProvider: ContextProvider<typeof selectedEleContext, WebwriterNeuralNetwork>
  protected panelProvider: ContextProvider<typeof panelContext, WebwriterNeuralNetwork>

  /** @internal Lets context consumers outside the component tree reach the providers. */
  private contextRoot?: ContextRoot

  /** @internal Observes the host's size so we can detect fullscreen changes. */
  private resizeObserver?: ResizeObserver

  /** @internal Last observed fullscreen state, used to detect changes from the ResizeObserver. */
  private wasFullscreen = false

  /** @internal Whether the menu was below the canvas at the last observed size. */
  private wasStacked = false

  // LIFECYCLE - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  /**
   * Creates context providers for all data channels and initializes defaults via utility modules.
   * @internal
   */
  constructor() {
    super()
    this.setupStatusProvider = new ContextProvider(this, {context: setupStatusContext, initialValue: SetupUtils.defaultSetupStatus})
    this.editableProvider = new ContextProvider(this, {context: editableContext, initialValue: false})
    this.settingsProvider = new ContextProvider(this, {context: settingsContext, initialValue: JSON.parse(JSON.stringify(SettingsUtils.defaultSettings))})
    this.qAndAProvider = new ContextProvider(this, {context: qAndAContext, initialValue: [...QAndAUtils.defaultQAndA]})
    this.canvasProvider = new ContextProvider(this, {context: canvasContext})
    this.networkProvider = new ContextProvider(this, {context: networkContext})
    this.layerConfsProvider = new ContextProvider(this, {context: layerConfsContext, initialValue: []})
    this.layerConnectionConfsProvider = new ContextProvider(this, {context: layerConnectionConfsContext, initialValue: []})
    this.dataSetProvider = new ContextProvider(this, {context: dataSetContext, initialValue: DataSetUtils.defaultDataSet})
    this.availableDataSetsProvider = new ContextProvider(this, {context: availableDataSetsContext, initialValue: DataSetUtils.defaultAvailableDataSets})
    this.trainOptionsProvider = new ContextProvider(this, {context: trainOptionsContext, initialValue: <TrainOptions>(JSON.parse(JSON.stringify(ModelUtils.defaultTrainOptions)))})
    this.modelConfProvider = new ContextProvider(this, {context: modelConfContext, initialValue: <ModelConf>(JSON.parse(JSON.stringify(ModelUtils.defaultModelConf)))})
    this.selectedProvider = new ContextProvider(this, {context: selectedContext, initialValue: {}})
    this.selectedEleProvider = new ContextProvider(this, {context: selectedEleContext})
    this.panelProvider = new ContextProvider(this, {context: panelContext})
  }

  /**
   * Lit lifecycle hook. Attaches a ContextRoot to the document body to enable
   * using context outside the component tree when necessary.
   * @internal
   */
  connectedCallback(): void {
    super.connectedCallback()
    this.contextRoot = new ContextRoot()
    this.contextRoot.attach(document.body)

    this.wasFullscreen = this.isFullscreen
    this.wasStacked = this.clientWidth < STACK_WIDTH
    this.resizeObserver = new ResizeObserver(() => {
      // the canvas changes its shape when the menu moves below it
      const stacked = this.clientWidth < STACK_WIDTH
      if (stacked !== this.wasStacked) {
        this.wasStacked = stacked
        requestAnimationFrame(() => this.canvas?.fit())
      }
      const isFullscreen = this.isFullscreen
      if (isFullscreen !== this.wasFullscreen) {
        this.wasFullscreen = isFullscreen
        this.requestUpdate()
      }
    })
    this.resizeObserver.observe(this)
    void this.loadRows(this.dataSet)
  }

  /**
   * Lit lifecycle hook. Disconnects the fullscreen resize observer.
   * @internal
   */
  disconnectedCallback(): void {
    super.disconnectedCallback()
    this.resizeObserver?.disconnect()
    this.contextRoot?.detach(document.body)
  }

  // FILES - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  /** Reads a CSV file (features, then the label column) as a new data set; resolves to a function that adds and selects it. */
  importCsv([file]: File[]) { return this.configurationController.prepareCsvFile(file) }
  /** Reads an exported `.json` configuration (`version: 1`; `weights` are ignored); resolves to a function that replaces the network and data sets. */
  importJson([file]: File[]) { return this.configurationController.prepareConfigFile(file) }
  /** Resolves to a CSV file of the active data set, with a header row and the label last. */
  exportCsv() { return this.configurationController.exportCsvFile() }
  /** Resolves to a JSON file of the configuration (`version: 1`) and, once trained, the weights and biases under `weights`. */
  exportJson() { return this.configurationController.exportModelFile() }

  // ACTIONS - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  private persistConfiguration<K extends keyof ConfigurationData>(key: K, value: ConfigurationData[K]) {
    if (this.restoringConfiguration || !this.isConnected) return
    // the block keeps its own copy, because the widget changes its arrays in place.
    // Layers of older versions hold the graphic of their activation as a data
    // URL, which the cards look up by name: it is left out.
    const omit = (name: string, part: unknown) => (key === 'layerConfs' && name === 'img' ? undefined : part)
    this.#data.set({[key]: JSON.parse(JSON.stringify(value, omit))})
  }

  /**
   * Makes a data set the active one, which saves it to the data block as
   * it is, then loads the rows of a built-in data set that has none. The
   * loaded rows stay in memory and are not written to the block.
   * @internal
   */
  useDataSet(dataSet: DataSet): Promise<void> {
    this.dataSet = dataSet
    return this.loadRows(dataSet)
  }

  // Loads the rows of a built-in data set that has none, in memory only. They
  // are used only if the data set is still the active one when they arrive: a
  // data set selected or restored from the block meanwhile wins.
  private async loadRows(dataSet: DataSet): Promise<void> {
    const loaded = await DataSetUtils.loadData(dataSet)
    if (loaded === dataSet || this.dataSet !== dataSet) return
    this.restoringConfiguration = true
    try {
      this.availableDataSets = this.availableDataSets.map((entry) => (entry === dataSet ? loaded : entry))
      this.dataSet = loaded
    } finally {
      this.restoringConfiguration = false
    }
  }

  private restoreConfiguration(saved: ConfigurationData) {
    this.restoringConfiguration = true
    try {
      this.settings = structuredClone(saved.settings)
      this.qAndA = structuredClone(saved.qAndA)
      this.layerConfs = structuredClone(saved.layerConfs)
      this.layerConnectionConfs = structuredClone(saved.layerConnectionConfs)
      this.dataSet = structuredClone(saved.dataSet)
      this.availableDataSets = structuredClone(saved.availableDataSets)
      this.trainOptions = structuredClone(saved.trainOptions)
    } finally {
      this.restoringConfiguration = false
    }
    void this.loadRows(this.dataSet)
  }

  /**
   * Whether the editor is in fullscreen mode.
   * @internal
   */
  private get isFullscreen(): boolean {
      return this.ownerDocument.fullscreenElement === this;
  }

  /**
   * Toggles fullscreen mode using the Fullscreen API and requests a re-render afterwards.
   * @internal
   */
  private async _onFullscreenToggle() {
    if (this.isFullscreen) {
      await this.ownerDocument.exitFullscreen();
      this.wasFullscreen = false
      this.requestUpdate()
    } else {
      try {
          await this.requestFullscreen();
          this.wasFullscreen = true
          this.requestUpdate()
      } catch (error) {
          console.error(this.msg("Failed to enter fullscreen mode."));
      }
    }
  }

  // RENDER --------------------------------------------------------------------

  /**
   * Rendering
   * 
   * @returns An array of TemplateResult parts composing the UI.
   */
  render(): TemplateResult<1>[] {
    const renderedHTML: TemplateResult<1>[] = []
    renderedHTML.push(html` <canvas-area
      part="canvas"
      class="${!this.panel ? 'right-collapsed' : ''}"
      @click=${()=>{this.dispatchEvent(new Event("focus"))}}
      @canvas-created="${(e: CustomEvent<CCanvas>) => {
        this.canvas = e.detail
      }}"
      .fullscreen=${this.isFullscreen}
      @toggle-fullscreen="${this._onFullscreenToggle}"
    >
    </canvas-area>`)
    if (this.setupStatus.loading) {
      renderedHTML.push(html`
        <div id="loadingPage">
          <div id="loadingDiv">
            <h1>${this.msg("Loading")}</h1>
            <sl-spinner style="font-size: 3rem;"></sl-spinner>
          </div>
        </div>
      `)
    } else {
      renderedHTML.push(html`
        <div id="divider" class="${!this.panel ? 'hidden' : ''}"></div>

        <menu-area
          part="menu"
          class="${!this.panel ? 'right-collapsed' : ''}"
          @set-train-metrics-container="${(e: CustomEvent<HTMLDivElement>) =>
            this.modelController.setTrainMetricsContainer(e.detail)}"
        ></menu-area>

        <c-network @tensor-confs-updated=${() => this.canvas?.requestUpdate()}></c-network>
      `)
    }
    return [html`<div id="shell">${renderedHTML}</div>`]
  }
}
