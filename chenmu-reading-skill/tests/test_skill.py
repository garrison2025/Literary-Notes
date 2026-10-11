import json, unittest, sys, tempfile, math
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from validate_job import check
from render_book import render_frame,locate,subcues,draw_cover,music_mix

class SkillTests(unittest.TestCase):
    def setUp(self):
        self.job=json.loads((ROOT/'examples/demo.json').read_text(encoding='utf8'))
    def test_demo_preview_schema(self):
        self.assertEqual(check(self.job,strict=False),[])
    def test_unverified_example_rejected_as_production(self):
        self.assertTrue(check(self.job,strict=True))
    def test_scene_mismatch_rejected(self):
        job=json.loads(json.dumps(self.job))
        job['chapters'][0]['scenes'][1]['text']='故意写错'
        self.assertIn('do not exactly concatenate',str(check(job,strict=False)))
    def test_action_name_rejected(self):
        job=json.loads(json.dumps(self.job));job['chapters'][0]['scenes'][0]['action']='photo_zoom'
        self.assertTrue(any('unsupported action' in x for x in check(job,strict=False)))
    def test_full_demo_timeline(self):
        meta=[{'index':0,'start':0.,'duration':10.,'end':10.}]
        scenes,cues,status=locate(meta,None,self.job)
        self.assertEqual(len(scenes),4);self.assertTrue(len(cues)>3)
        self.assertEqual(status,'estimate_unverified')
    def test_single_caption_card_inside_safe_zone(self):
        meta=[{'index':0,'start':0.,'duration':10.,'end':10.}]
        scenes,cues,_=locate(meta,None,self.job)
        frame=np.asarray(render_frame(3.,self.job,scenes,cues))
        self.assertEqual(tuple(frame.shape),(1280,720,3))
        # Voice caption white pixels must stay within bordered panel.
        inner=frame[1046:1185,85:635]
        self.assertGreater(int(((inner[:,:,0]>200)&(inner[:,:,1]>200)).sum()),40)
        self.assertEqual(tuple(frame[1028,20]),(11,25,38))
    def test_actual_object_motion(self):
        scenes=[{'start':0.,'end':5.,'action':'calendar','headline':'演示动作','chapter':0}]
        cues=[]
        a=np.asarray(render_frame(.5,self.job,scenes,cues),dtype=np.int16)
        b=np.asarray(render_frame(4.4,self.job,scenes,cues),dtype=np.int16)
        self.assertGreater(float(np.abs(a[370:850]-b[370:850]).mean()),2.)
    def test_music_no_external_samples(self):
        x=np.zeros(24000*2,dtype=np.float32)
        audio=music_mix(x)
        self.assertEqual(audio.shape,(24000*2,2))
        self.assertGreater(float(np.std(audio)),1e-5)
    def test_cover_created(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'cover.jpg';draw_cover(self.job,p)
            self.assertGreater(p.stat().st_size,10000)

if __name__=='__main__':unittest.main()