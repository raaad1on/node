import { IObservatoryOutbound } from '@common/utils/observatory';

export class GetObservatoryResponseModel {
    public collectedAt: string;
    public outbounds: IObservatoryOutbound[];

    constructor(collectedAt: string, outbounds: IObservatoryOutbound[]) {
        this.collectedAt = collectedAt;
        this.outbounds = outbounds;
    }
}
