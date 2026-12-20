// g++ -O3 bounce.cpp -o bounce
// ./bounce | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1280x720 -r 60 -i - -c:v libx264 -crf 12 -pix_fmt yuv420p -movflags +faststart bounce.mp4
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>

struct Color { unsigned char r,g,b; };
Color backdrop[720][1280], image[720][1280];
Color mix(Color a, Color b, double f) {
    auto channel = [f](int u,int v){return (unsigned char)std::round(u+(v-u)*f);};
    return {channel(a.r,b.r),channel(a.g,b.g),channel(a.b,b.b)};
}
double height(int frame) {
    // Time relative to the apex and duration of the next fall, in frames.
    double t=frame, half=36;
    while (t>half && half>0.0001) {
        t-=half;
        half*=0.84;
        t-=half;
    }
    return half<=0.0001 ? 588.35 : 588.35+(t*t-half*half)/3;
}
int main(){
    const Color bg{8,15,21}, line{82,103,123};
    for (auto &row:backdrop) for(auto &pixel:row) pixel=bg;
    for(int x=169;x<1111;++x)
        for(int y=621;y<=625;++y)
            backdrop[y][x]=mix(bg,line,std::abs(y-623)==2 ? .22 : 1);
    for(int frame=0;frame<480;++frame){
        std::memcpy(image,backdrop,sizeof(image));
        double cy=height(frame);
        for(int y=int(cy)-35;y<=int(cy)+35;++y)
            for(int x=605;x<675;++x){
                double u=x+.5-640,v=y+.5-cy;
                double coverage=std::clamp(34.2-std::hypot(u,v),0.,1.);
                double d=std::hypot(u+17,v+25)/65;
                Color top{97,196,249}, mid{86,179,240}, lower{71,157,230}, edge{48,123,214};
                Color shade=d<.4 ? mix(top,mid,d/.4) :
                            d<.65 ? mix(mid,lower,(d-.4)/.25) : mix(lower,edge,(d-.65)/.35);
                image[y][x]=mix(image[y][x],shade,coverage);
            }
        if(std::fwrite(image,sizeof(image),1,stdout)!=1) return 1;
    }
}
