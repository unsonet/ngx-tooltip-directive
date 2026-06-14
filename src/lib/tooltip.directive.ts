import { objectFilter } from '@unsonet/js-utils';
import { Directive, ElementRef, HostListener, Input, ComponentFactoryResolver, EmbeddedViewRef, ApplicationRef, Injector, ComponentRef, OnInit, Output, EventEmitter, OnDestroy, Inject, Optional, SimpleChanges } from '@angular/core';
import { TooltipComponent } from './tooltip/tooltip.component';
import { TooltipOptionsService } from './options.service';
import { defaultOptions, backwardCompatibilityOptions } from './options';
import { TooltipOptions } from './options.interface';

export interface AdComponent {
    data: any;
    show: boolean;
    close: boolean;
    events: any;
}

@Directive({
    selector: '[tooltip]',
    exportAs: 'tooltip',
    standalone: false,
})

export class TooltipDirective implements OnInit, OnDestroy {
    hideTimeoutId!: number;
    destroyTimeoutId!: number;
    hideAfterClickTimeoutId!: number;
    createTimeoutId!: number;
    showTimeoutId!: number;
    componentRef: any;
    elementPosition: any;
    _id: any;
    _options: any = {};
    _defaultOptions: any;
    _destroyDelay!: number;
    componentSubscribe: any;
    _contentType: "string" | "html" | "template" = "string";
    _showDelay!: number;
    _hideDelay!: number;
    _zIndex!: number;
    _tooltipClass!: string;
    _animationDuration!: number;
    _maxWidth!: string;
    private _scrollContext!: HTMLElement | ElementRef;

    // Добавляем новые входные параметры
    @Input('clickOutside') clickOutside!: boolean;
    @Input('toggler') toggler!: boolean;

    @Input('options') set options(value: TooltipOptions) {
        if (value && defaultOptions) {
            this._options = value;
        }
    }
    get options() {
        return this._options;
    }

    @Input('tooltip') tooltipValue!: string;
    @Input('placement') placement!: string;
    @Input('autoPlacement') autoPlacement!: boolean;

    // Content type
    @Input('content-type') set contentTypeBackwardCompatibility(value: "string" | "html" | "template") {
        if (value) {
            this._contentType = value;
        }
    }
    @Input('contentType') set contentType(value: "string" | "html" | "template") {
        if (value) {
            this._contentType = value;
        }
    }
    get contentType() {
        return this._contentType;
    }

    @Input('hide-delay-mobile') hideDelayMobile!: number;
    @Input('hideDelayTouchscreen') hideDelayTouchscreen!: number;

    // z-index
    @Input('z-index') set zIndexBackwardCompatibility(value: number) {
        if (value) {
            this._zIndex = value;
        }
    }
    @Input('zIndex') set zIndex(value: number) {
        if (value) {
            this._zIndex = value;
        }
    }
    get zIndex() {
        return this._zIndex;
    }

    // Animation duration
    @Input('animation-duration') set animationDurationBackwardCompatibility(value: number) {
        if (value) {
            this._animationDuration = value;
        }
    }
    @Input('animationDuration') set animationDuration(value: number) {
        if (value) {
            this._animationDuration = value;
        }
    }
    get animationDuration() {
        return this._animationDuration;
    }

    @Input('trigger') trigger!: string;

    // Tooltip class
    @Input('tooltip-class') set tooltipClassBackwardCompatibility(value: string) {
        if (value) {
            this._tooltipClass = value;
        }
    }
    @Input('tooltipClass') set tooltipClass(value: string) {
        if (value) {
            this._tooltipClass = value;
        }
    }
    get tooltipClass() {
        return this._tooltipClass;
    }

    @Input('display') display!: boolean;
    @Input('display-mobile') displayMobile!: boolean;
    @Input('displayTouchscreen') displayTouchscreen!: boolean;
    @Input('shadow') shadow!: boolean;
    @Input('theme') theme!: "dark" | "light";
    @Input('offset') offset!: number;
    @Input('width') width!: string | number;

    // Max width
    @Input('max-width') set maxWidthBackwardCompatibility(value: string) {
        if (value) {
            this._maxWidth = value;
        }
    }
    @Input('maxWidth') set maxWidth(value: string) {
        if (value) {
            this._maxWidth = value;
        }
    }
    get maxWidth() {
        return this._maxWidth;
    }

    @Input('id') id: any;

    // Show delay
    @Input('show-delay') set showDelayBackwardCompatibility(value: number) {
        if (value) {
            this._showDelay = value;
        }
    }
    @Input('showDelay') set showDelay(value: number) {
        if (value) {
            this._showDelay = value;
        }
    }
    get showDelay() {
        return this._showDelay;
    }

    // Hide delay
    @Input('hide-delay') set hideDelayBackwardCompatibility(value: number) {
        if (value) {
            this._hideDelay = value;
        }
    }
    @Input('hideDelay') set hideDelay(value: number) {
        if (value) {
            this._hideDelay = value;
        }
    }
    get hideDelay() {
        return this._hideDelay;
    }
    @Input('hideDelayAfterClick') hideDelayAfterClick!: number;
    @Input('hideDelayAfterHover') hideDelayAfterHover!: number;
    @Input('pointerEvents') pointerEvents!: 'auto' | 'none';
    @Input('position') position!: { top: number, left: number };

    // Scroll Context
    @Input('scroll-context') set scrollContextBackwardCompatibility(value: HTMLElement | ElementRef) {
        if (value) {
            this._scrollContext = value;
        }
    }
    @Input('scrollContext') set scrollContext(value: HTMLElement | ElementRef) {
        if (value) {
            this._scrollContext = value;
        }
    }
    get scrollContext() {
        return this._scrollContext;
    }

    get isTooltipDestroyed() {
        return this.componentRef && this.componentRef.hostView.destroyed;
    }

    get destroyDelay() {
        if (this._destroyDelay) {
            return this._destroyDelay;
        } else {
            return Number(this.getHideDelay()) + Number(this.options['animationDuration']);
        }
    }

    set destroyDelay(value: number) {
        this._destroyDelay = value;
    }

    get tooltipPosition() {
        if (this.options['position']) {
            return this.options['position'];
        } else {
            return this.elementPosition;
        }
    }

    @Output() events: EventEmitter<any> = new EventEmitter<any>();

    constructor(
        @Optional() @Inject(TooltipOptionsService) private initOptions: any,
        private elementRef: ElementRef,
        private componentFactoryResolver: ComponentFactoryResolver,
        private appRef: ApplicationRef,
        private injector: Injector) { }

    @HostListener('focusin')
    @HostListener('mouseenter')
    onMouseEnter() {
        if (this.isDisplayOnHover === false) {
            return;
        }
        this.show();
    }

    @HostListener('focusout')
    @HostListener('mouseleave')
    onMouseLeave() {
        this.onMouseLeaveHandler();
    }

    @HostListener('click')
    onClick() {
        if (this.isDisplayOnClick === false) {
            return;
        }
        if (this.options['toggler']) {
            if (this.componentRef && !this.isTooltipDestroyed) {
                this.destroyTooltip();
            } else {
                this.show();
            }
        } else {
            this.show();
        }
    }

    ngOnInit(): void { }

    ngOnChanges(changes: SimpleChanges) {
        this.initOptions = this.renameProperties(this.initOptions);
        let changedOptions = this.getProperties(changes);
        changedOptions = this.renameProperties(changedOptions);
        this.applyOptionsDefault(defaultOptions, changedOptions);
    }

    ngOnDestroy(): void {
        this.destroyTooltip({ fast: true });
        if (this.componentSubscribe) {
            this.componentSubscribe.unsubscribe();
        }
        if (this.componentRef) {
            const domElem = (this.componentRef.hostView as EmbeddedViewRef<any>).rootNodes[0] as HTMLElement;
            if (domElem) {
                domElem.removeEventListener('mouseenter', this.onMouseEnterTooltip);
                domElem.removeEventListener('mouseleave', this.onMouseLeaveTooltip);
            }
        }
        // Удаляем обработчик событий клика на уровне документа при уничтожении директивы
        document.removeEventListener('click', this.handleDocumentClick.bind(this));
        document.removeEventListener('contextmenu', this.handleDocumentClick.bind(this));
        window.removeEventListener('resize', this.handleDocumentResize.bind(this));
        document.removeEventListener('resize', this.handleDocumentResize.bind(this));
    }

    getShowDelay() {
        return this.options['showDelay'];
    }

    getHideDelay() {
        const hideDelay = this.options['hideDelay'];
        const hideDelayTouchscreen = this.options['hideDelayTouchscreen'];
        return this.isTouchScreen ? hideDelayTouchscreen : hideDelay;
    }

    getProperties(changes: SimpleChanges) {
        let directiveProperties: any = {}
        let customProperties: any = {};
        let allProperties: any = {};
        for (var prop in changes) {
            if (prop !== 'options' && prop !== 'tooltipValue') {
                directiveProperties[prop] = changes[prop].currentValue;
            }
            if (prop === 'options') {
                customProperties = changes[prop].currentValue;
            }
        }
        allProperties = Object.assign({}, customProperties, directiveProperties);
        return allProperties;
    }

    renameProperties(options: any) {
        for (var prop in options) {
            let correctPropName = backwardCompatibilityOptions[prop] || (() => {
                let tag = 'BackwardCompatibility';
                return prop.endsWith(tag) ? prop.replace(tag, '') : undefined
            })();
            if (correctPropName) {
                options[correctPropName] = options[prop];
                delete options[prop];
            }
        }
        return options;
    }

    getElementPosition(): void {
        this.elementPosition = this.elementRef.nativeElement.getBoundingClientRect();
    }

    createTooltip(): void {
        this.clearTimeouts();
        this.getElementPosition();
        this.createTimeoutId = window.setTimeout(() => {
            this.appendComponentToBody(TooltipComponent);
        }, this.getShowDelay());
        this.showTimeoutId = window.setTimeout(() => {
            this.showTooltipElem();
        }, this.getShowDelay());
    }

    destroyTooltip(options = {
        fast: false
    }): void {
        this.clearTimeouts();
        if (this.isTooltipDestroyed === false) {
            this.hideTimeoutId = window.setTimeout(() => {
                this.hideTooltip();
            }, options.fast ? 0 : this.getHideDelay());
            this.destroyTimeoutId = window.setTimeout(() => {
                if (!this.componentRef || this.isTooltipDestroyed) {
                    return;
                }
                this.appRef.detachView(this.componentRef.hostView);
                this.componentRef.destroy();
                this.events.emit({
                    type: 'hidden',
                    position: this.tooltipPosition
                });
            }, options.fast ? 0 : this.destroyDelay);
        }
    }

    showTooltipElem(): void {
        this.clearTimeouts();
        (<AdComponent>this.componentRef.instance).show = true;
        this.events.emit({
            type: 'show',
            position: this.tooltipPosition
        });
    }

    hideTooltip(): void {
        if (!this.componentRef || this.isTooltipDestroyed) {
            return;
        }
        (<AdComponent>this.componentRef.instance).show = false;
        this.events.emit({
            type: 'hide',
            position: this.tooltipPosition
        });
    }

     appendComponentToBody(component: any, data: any = {}): void {
        this.componentRef = this.componentFactoryResolver
            .resolveComponentFactory(component)
            .create(this.injector);
        (<AdComponent>this.componentRef.instance).data = {
            value: this.tooltipValue,
            element: this.elementRef.nativeElement,
            elementPosition: this.tooltipPosition,
            options: this.options
        };
        this.appRef.attachView(this.componentRef.hostView);
        const domElem = (this.componentRef.hostView as EmbeddedViewRef<any>).rootNodes[0] as HTMLElement;
        // Используем scrollContext, если он установлен, иначе добавляем в body
        const container = this.scrollContext ? this.getNativeElement(this.scrollContext) : document.body;
        container.appendChild(domElem);
        // Добавляем слушатель событий для tooltip
        domElem.addEventListener('mouseenter', this.onMouseEnterTooltip.bind(this));
        domElem.addEventListener('mouseleave', this.onMouseLeaveTooltip.bind(this));
        this.componentSubscribe = (<AdComponent>this.componentRef.instance).events.subscribe((event: any) => {
            this.handleEvents(event);
        });
    }

    private getNativeElement(elementRef: HTMLElement | ElementRef): HTMLElement {
        if (elementRef instanceof ElementRef) {
            return elementRef.nativeElement;
        } else {
            return elementRef;
        }
    }

    clearTimeouts(): void {
        if (this.createTimeoutId) {
            clearTimeout(this.createTimeoutId);
        }
        if (this.showTimeoutId) {
            clearTimeout(this.showTimeoutId);
        }
        if (this.hideTimeoutId) {
            clearTimeout(this.hideTimeoutId);
        }
        if (this.destroyTimeoutId) {
            clearTimeout(this.destroyTimeoutId);
        }
    }

    get isDisplayOnHover(): boolean {
        if (this.options['display'] == false) {
            return false;
        }
        if (this.options['displayTouchscreen'] == false && this.isTouchScreen) {
            return false;
        }
        if (this.options['trigger'] !== 'hover') {
            return false;
        }
        return true;
    }

    get isDisplayOnClick(): boolean {
        if (this.options['display'] == false) {
            return false;
        }
        if (this.options['displayTouchscreen'] == false && this.isTouchScreen) {
            return false;
        }
        if (this.options['trigger'] != 'click') {
            return false;
        }
        return true;
    }

    get isTouchScreen() {
        var prefixes = ' -webkit- -moz- -o- -ms- '.split(' ');
        var mq = function (query: any) {
            return window.matchMedia(query).matches;
        }
        if (('ontouchstart' in window)) {
            return true;
        }
        // include the 'heartz' as a way to have a non matching MQ to help terminate the join
        // https://git.io/vznFH
        var query = ['(', prefixes.join('touch-enabled),('), 'heartz', ')'].join('');
        return mq(query);
    }

    applyOptionsDefault(defaultOptions: any, options: any): void {
        let directiveOptions = {
            'placement': this.placement,
            'autoPlacement': this.autoPlacement,
            'contentType': this.contentType,
            'showDelay': this.showDelay,
            'hideDelay': this.hideDelay,
            'hideDelayMobile': this.hideDelayMobile,
            'hideDelayTouchscreen': this.hideDelayTouchscreen,
            'zIndex': this.zIndex,
            'animationDuration': this.animationDuration,
            'trigger': this.trigger,
            'tooltipClass': this.tooltipClass,
            'display': this.display,
            'displayMobile': this.displayMobile,
            'displayTouchscreen': this.displayTouchscreen,
            'shadow': this.shadow,
            'theme': this.theme,
            'offset': this.offset,
            'maxWidth': this.maxWidth,
            'id': this.id,
            'hideDelayAfterClick': this.hideDelayAfterClick,
            'hideDelayAfterHover': this.hideDelayAfterHover,
            'scrollContext': this.scrollContext,
            'pointerEvents': this.pointerEvents,
            'toggler': this.toggler,
            'clickOutside': this.clickOutside,

        };
        this.options = Object.assign({}, defaultOptions, this.initOptions || {}, this.options, options, objectFilter(directiveOptions, (key, value) => value != undefined));
    }

    handleEvents(event: any) {
        if (event.type === 'shown') {
            this.events.emit({
                type: 'shown',
                position: this.tooltipPosition
            });
        }
    }

    // Метод для обработки кликов на уровне документа
    private handleDocumentClick(event: MouseEvent) {
        // Проверяем, что клик был сделан вне компонента эмиттера и вне tooltip
        const clickedInsideEmitter = this.elementRef.nativeElement.contains(event.target);
        const clickedInsideTooltip = this.componentRef?.location?.nativeElement?.contains(event.target);

        if (!clickedInsideEmitter && !clickedInsideTooltip && this.options['clickOutside']) {
            this.destroyTooltip();
        }
    }

    private handleDocumentResize(event: MouseEvent) {
        this.destroyTooltip();
    }

    public show() {
        if (!this.tooltipValue) {
            return;
        }
        // Уничтожаем предыдущий tooltip, если он существует
        if (this.componentRef && !this.isTooltipDestroyed) {
            this.destroyTooltip({ fast: true });
        }
        if (!this.componentRef || this.isTooltipDestroyed) {
            this.createTooltip();
            // Добавляем обработчик событий клика на уровне документа при показе tooltip
            if (this.options['clickOutside']) {
                document.addEventListener('click', this.handleDocumentClick.bind(this));
                document.addEventListener('contextmenu', this.handleDocumentClick.bind(this));
            }
            window.addEventListener('resize', this.handleDocumentResize.bind(this));
            document.addEventListener('resize', this.handleDocumentResize.bind(this));
        } else if (!this.isTooltipDestroyed) {
            this.showTooltipElem();
        }
    }

    public hide() {
        this.destroyTooltip();
    }

    onMouseEnterTooltip() {
        if (this.destroyTimeoutId) {
            clearTimeout(this.destroyTimeoutId);
        }
    }

    onMouseLeaveHandler() {
        let trigger = this.options['trigger'];
        let hideDelay = trigger == 'hover' ? this.options['hideDelayAfterHover'] : trigger == 'click' ? this.options['hideDelayAfterClick'] : null;
        if (hideDelay || (!hideDelay && (trigger == 'hover'))) {
            this.destroyTimeoutId = window.setTimeout(() => {
                this.destroyTooltip();
            }, hideDelay || 0);
        }
    }

    onMouseLeaveTooltip(event: any) {
        const domElem = (this.componentRef.hostView as EmbeddedViewRef<any>).rootNodes[0] as HTMLElement;
        if (!event?.relatedTarget || !domElem.contains(event.relatedTarget)) {
            this.onMouseLeaveHandler();
        }
    }
}
