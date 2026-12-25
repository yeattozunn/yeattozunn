import mediapipe as mp,cv2,numpy as np,sys
from mediapipe.tasks.python import vision,BaseOptions
L=vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='fl.task'),output_facial_transformation_matrixes=True,output_face_blendshapes=False,min_face_detection_confidence=.2))
for src,name in zip(sys.argv[1::2],sys.argv[2::2]):
    im=cv2.imread(src,cv2.IMREAD_UNCHANGED)
    if im.ndim==3 and im.shape[2]==4:
        a=im[...,3:]/255.;im=(im[...,:3]*a+128*(1-a)).astype(np.uint8)
    x0=y0=0;s=1
    r=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=cv2.cvtColor(im,cv2.COLOR_BGR2RGB)))
    if not r.face_landmarks:print(name,'none',im.shape);continue
    h,w=im.shape[:2];q=np.array([[p.x*w,p.y*h,p.z*w] for p in r.face_landmarks[0]]);np.save(name+'.npy',q);M=r.facial_transformation_matrixes[0][:3,:3]
    print(name,im.shape,'box',q[:,:2].min(0).round(),q[:,:2].max(0).round(),'yaw/pitch/roll',np.degrees([np.arctan2(M[0,2],M[2,2]),np.arcsin(-M[1,2]),np.arctan2(M[1,0],M[1,1])]).round(1))
    c=q[:,:2].mean(0);R=(q[:,:2].max(0)-q[:,:2].min(0)).max()*.95;a=im[max(0,int(c[1]-R)):int(c[1]+R*.8),max(0,int(c[0]-R*.85)):int(c[0]+R*.85)];cv2.imwrite(name+'_crop.png',cv2.resize(a,(900,int(900*a.shape[0]/a.shape[1])),interpolation=cv2.INTER_CUBIC))
